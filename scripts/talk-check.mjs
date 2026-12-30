// 聊天補強的整條路：引用、表情包、自動整理記憶、收藏和查找。用假的 API，不會連到真的服務。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { openWithFakeApi, tinyGif } from './fake-api.mjs'

const { page, sent, answer, find, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(process.argv[2] ?? 'http://localhost:5173/')
const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) }
const lastUser = () => sent.at(-1).messages.filter((m) => m.role === 'user').at(-1).content
const act = async (text, action) => { await find('.log [data-message]').filter({ hasText: text }).last().click(); await find(`[data-action=${action}]`).click() }

/** 你引用他、他引用你；點引用跳回原本那句；重新整理還在。 */
async function quote() {
  await go('chat/room?id=him')
  answer.text = '<quote>明天要不要</quote>几点？\n我来接你。'
  await say('明天要不要去看展')
  await until('我来接你。')
  const his = find('.log [data-side=him]').filter({ hasText: '几点？' }).last()
  await his.locator('.quote').getByText('明天要不要去看展').waitFor()
  assert.match(systemOf(sent.at(-1)), /<quote>…<\/quote>/)
  await act('我来接你。', 'quote')
  await find('.bottom .quote').getByText('我来接你。').waitFor()
  await shot('quote-bar')
  answer.text = '那说好了。'
  await say('好，我带伞')
  await until('那说好了。')
  assert.match(lastUser(), /我来接你。[^]*\n好，我带伞$/)
  assert.ok(sent.at(-1).messages.some((m) => m.role === 'assistant' && m.content === '<quote>明天要不要去看展</quote>几点？'))
  assert.equal(await find('.bottom .quote').count(), 0)
  await page.reload()
  await his.locator('.quote [data-role=quote]').click()
  await find('.log [data-mark]').filter({ hasText: '明天要不要去看展' }).waitFor()
  await shot('quote')
}
/** 聊了很久以後，點引用跳回很前面，再一鍵回到最新。 */
async function far() {
  await page.evaluate(async () => {
    const open = (name) => new Promise((done, bad) => { const r = indexedDB.open(name); r.onsuccess = () => done(r.result); r.onerror = () => bad(r.error) })
    for (const { name } of await indexedDB.databases()) {
      const db = await open(name)
      for (const store of db.objectStoreNames) {
        const tx = db.transaction(store, 'readwrite').objectStore(store)
        const keys = await new Promise((done) => { const r = tx.getAllKeys(); r.onsuccess = () => done(r.result) })
        const key = keys.find((k) => String(k).includes('chat_messages:him'))
        if (!key) continue
        const row = await new Promise((done) => { const r = tx.get(key); r.onsuccess = () => done(r.result) })
        const list = Array.isArray(row) ? row : row.rows ?? row.value
        const first = list[0]
        for (let i = 0; i < 400; i++) list.push({ id: `old${i}`, from: i % 2 ? 'me' : 'them', text: `第 ${i} 句`, at: first.at + i })
        list.push({ id: 'cite', from: 'them', text: '还记得这句吗', at: Date.now(), quote: { id: 'old40', text: '第 40 句' } })
        await new Promise((done) => { const r = tx.put(row, tx.keyPath ? undefined : key); r.onsuccess = done })
      }
      db.close()
    }
  })
  await page.reload()
  await find('[data-message=cite] [data-role=quote]').click()
  await find('[data-message=old40][data-mark]').waitFor()
  const seen = await find('[data-message=old40]').boundingBox()
  assert.ok(seen.y > 80 && seen.y < 700, `y=${seen.y}`)
  assert.ok(await find('.log [data-message]').count() < 260)
  await page.waitForTimeout(200)
  await shot('far')
  const down = await find('[data-role=latest]').boundingBox()
  assert.ok(down.y > 600 && down.y + down.height < 755, `down y=${down.y}`)
  await find('[data-role=latest]').click()
  await until('还记得这句吗')
  await find('[data-role=latest]').waitFor({ state: 'detached' })
}
/** 聊滿五十則就整理一次：記下新的、改掉變了的，寫在那句下面；再聊幾句不會重複整理。 */
async function autoMemory() {
  const tidy = (b) => /挑出值得一直记住/.test(systemOf(b))
  await go('chat/settings?id=him&open=memory')
  await find('.library .add').or(find('.tools .add')).first().click()
  await find('[data-part=sheet] textarea').last().fill('我亲手写的一条')
  await find('[data-memory-save]').click()
  await find('.entry').getByText('我亲手写的一条').waitFor()
  await find('[data-part=sheet] .close').click()
  await go('chat/room?id=him')
  let asked
  answer.text = (body) => {
    if (!tidy(body)) return '周六见。'
    asked = body.messages.at(-1).content
    return '约好周六一起看展\n阿渡怕打雷｜打雷、下雨\n- 我亲手写的一条'
  }
  await say('周六看展别忘了')
  await until('周六见。')
  await find('[data-role=kept]').getByText('已记住 2 件事').waitFor()
  assert.match(asked, /已经记得的：\n- 我亲手写的一条/)
  assert.match(asked, /刚聊过的：[^]*周六看展别忘了\n[^]*周六见。/)
  await shot('memory-kept')
  const before = sent.length
  await say('好')
  await page.waitForFunction(() => [...document.querySelectorAll('.log [data-side=him]')].filter((x) => x.textContent.includes('周六见。')).length === 2)
  await page.waitForTimeout(300)
  assert.equal(sent.length, before + 1)
  await find('[data-role=kept]').click()
  await find('.entry').getByText('约好周六一起看展').waitFor()
  assert.equal(await find('.entry').count(), 3)
  await page.waitForTimeout(300)
  await shot('memory-sheet')
  await find('[data-set=auto-memory]').click()
  await shot('memory-every')
  await find('[role=radio]').getByText('关闭').click()
  await find('[data-set=auto-memory]').getByText('关闭').waitFor()
  await find('[data-part=sheet] .close').click()
}
/** 你收藏他的、他收藏你的；聊天記錄裡找得到、點了回到那一句、匯出；他的手機裡看得到他收藏了什麼。 */
async function history() {
  await go('chat/room?id=him')
  answer.text = '以后打雷就打给我。\n<star>有你在就不怕</star>'
  await say('有你在就不怕打雷了')
  await until('以后打雷就打给我。')
  await find('.log [data-side=him] ~ *').getByText('收藏了你的消息').last().waitFor()
  await act('以后打雷就打给我。', 'star')
  await page.getByText('已收藏').first().waitFor()
  answer.text = '记得。'
  await say('还记得吗')
  await until('记得。')
  assert.match(systemOf(sent.at(-1)), /收藏了你说过的这几句话：「以后打雷就打给我。」/)
  assert.match(systemOf(sent.at(-1)), /你已经收藏的，不用再收藏：「有你在就不怕打雷了」/)
  await go('chat/settings?id=him')
  await find('[data-open=history]').click()
  const box = find('[data-screen=chat-history]')
  await box.locator('[data-hit]').first().waitFor()
  await shot('history')
  await box.getByRole('tab', { name: '收藏' }).click()
  await box.getByText('你已收藏').waitFor()
  assert.equal(await box.locator('[data-hit]').count(), 2)
  await shot('history-star')
  const file = page.waitForEvent('download')
  await find('[data-act=export]').click()
  await shot('history-export')
  await find('[role=radio]').getByText('收藏的消息').click()
  const saved = await file
  assert.match(saved.suggestedFilename(), /的聊天记录\.txt$/)
  const text = await readFile(await saved.path(), 'utf8')
  assert.match(text, /有你在就不怕打雷了\n\n[^\n]+\n以后打雷就打给我。\n$/)
  await box.getByRole('tab', { name: '全部' }).click()
  await box.locator('input').fill('第 40 句')
  await box.locator('mark').first().waitFor()
  await shot('history-find')
  await box.locator('[data-hit=old40]').click()
  await find('[data-message=old40][data-mark]').waitFor()
  const seen = await find('[data-message=old40]').boundingBox()
  assert.ok(seen.y > 80 && seen.y < 700, `y=${seen.y}`)
  await page.goBack()
  await box.locator('mark').first().waitFor()
  assert.equal(await box.locator('input').inputValue(), '第 40 句')
}
/** 他的手機裡看得到他收藏了你哪句話，點了帶去聊天問他。 */
async function hisStars() {
  await go('his-phone/phone?with=c1')
  await find('.unlock').click()
  for (const n of '0520') await find('.keys').getByText(n, { exact: true }).click()
  await find('[data-app=chats]').click()
  await find('[data-chat=kept]').getByText('有你在就不怕打雷了').waitFor()
  await shot('his-chats')
  await find('[data-chat=kept]').click()
  await find('[data-act=ask]').waitFor()
  await page.waitForTimeout(300)
  await shot('his-kept')
  answer.text = '被你看到了。'
  await find('[data-act=ask]').click()
  await until('被你看到了。')
  assert.match(lastUser(), /翻到你收藏的这句话给你看[^]*「有你在就不怕打雷了」/)
}
/** 群聊裡引用另一位成員。 */
async function groupQuote() {
  await go('chat/room?id=club')
  answer.text = async (body) => {
    const names = [...new Set([...systemOf(body).matchAll(/【([^】]+)】/g)].map((m) => m[1]))]
    return `${names[0]}：周六老地方见\n${names[1]}：<quote>周六老地方</quote>又是我最早到`
  }
  await say('这周聚吗')
  await until('又是我最早到')
  const row = find('.log [data-side=him]').filter({ hasText: '又是我最早到' }).last()
  await row.locator('.quote [data-role=quote]').click()
  await find('.log [data-mark]').filter({ hasText: '周六老地方见' }).waitFor()
  await shot('group-quote')
}

/** 傳內建的表情、打名稱時的提示、角色傳回來、送給 AI 的寫法。 */
async function stickers() {
  await go('chat/room?id=him')
  await find('.tools [aria-label=表情]').click()
  await find('[data-tab=built-in]').click()
  await page.waitForTimeout(300)
  await shot('sticker-panel')
  answer.text = '抱紧。\n<sticker>抱抱</sticker>\n<voice>乖</voice>'
  await find('.stickers [data-sticker=miss]').click()
  await until('抱紧。')
  assert.match(lastUser(), /（发来一张表情包：想你）/)
  assert.match(systemOf(sent.at(-1)), /<sticker>…<\/sticker>/)
  assert.match(systemOf(sent.at(-1)), /可用的表情包：[^\n]*抱抱、/)
  await find('.log [data-side=him] img[alt="[抱抱]"]').last().waitFor()
  await find('[data-tab=recent]').click()
  await find('.stickers [data-sticker=miss]').waitFor()
  answer.text = '晚安。'
  await find('form textarea').fill('晚安')
  await find('[data-hint=night]').waitFor()
  await shot('sticker-hint')
  await find('[data-hint=night]').click()
  await find('.log [data-side=me] img[alt="[晚安]"]').waitFor()
  await until('晚安。')
  assert.equal(await find('form textarea').inputValue(), '')
  assert.ok(sent.at(-1).messages.some((m) => m.role === 'assistant' && m.content.includes('<sticker>抱抱</sticker>')))
  await page.waitForTimeout(300)
  await shot('stickers')
}
/** 上傳、AI 命名、連結清單、分組、改名、刪除；圖片直接收進表情包。 */
async function manage() {
  await page.route('https://pics.test/**', (route) => (route.request().url().includes('ok') ? route.fulfill({ contentType: 'image/gif', headers: { 'access-control-allow-origin': '*' }, body: tinyGif.buffer }) : route.abort()))
  await go('chat/stickers')
  const box = find('[data-screen=chat-stickers]')
  await box.locator('.packs').waitFor()
  await find('input[multiple]').setInputFiles([tinyGif, { ...tinyGif, name: '转圈圈.gif', buffer: Buffer.concat([tinyGif.buffer, Buffer.from([0])]) }])
  await box.getByText('已添加').or(page.getByText('已添加 2 个表情')).first().waitFor()
  await box.getByText('转圈圈').waitFor()
  const mine = box.locator('.grid .cell')
  assert.equal(await mine.count(), 2)
  // move.gif 有意義，先清空再請 AI 取名。
  await mine.first().click()
  await find('[data-part=sheet] input').fill('')
  await find('[data-act=sticker-save]').click()
  await box.getByText('1 个表情没有名称').waitFor()
  answer.text = '1. 「红蓝灯」'
  await find('[data-act=sticker-name]').click()
  await box.getByText('红蓝灯').waitFor()
  const asked = sent.at(-1).messages.at(-1).content
  assert.equal(asked.filter((p) => p.type === 'image_url').length, 1)
  await find('[data-act=pack-new]').click()
  await find('[data-part=sheet] input').fill('猫猫')
  await find('[data-act=sticker-done]').click()
  await box.locator('.pack[aria-selected=true]').getByText('猫猫').waitFor()
  await find('[data-act=sticker-import]').click()
  await find('[data-part=sheet] textarea').fill('探头 https://pics.test/ok.gif\n离线｜https://pics.test/no.png')
  await find('[data-act=sticker-done]').click()
  await box.getByText('离线', { exact: true }).waitFor()
  assert.equal(await mine.count(), 2)
  await shot('sticker-manage')
  await mine.first().click()
  await find('[data-place=mine]').click()
  await shot('sticker-edit')
  await find('[data-act=sticker-save]').click()
  await page.waitForFunction(() => document.querySelectorAll('[data-screen=chat-stickers] .grid .cell').length === 1)
  await page.reload()
  await find('[data-pack=mine]').click()
  await box.getByText('探头', { exact: true }).waitFor()
  await find('.packs .pack', { hasText: '猫猫' }).filter({ hasText: '猫猫' }).click()
  await find('[data-act=pack-remove]').click()
  await find('[data-role=danger]').click()
  await find('.packs .pack').filter({ hasText: '猫猫' }).waitFor({ state: 'detached' })
  await go('chat/room?id=him')
  await find('input[type=file]').first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 60, height: 60 } }) })
  await find('.log img.img').last().click()
  await find('[data-action=keep]').click()
  await page.getByText('已添加到「我的表情」').waitFor()
  await find('.tools [aria-label=表情]').click()
  await find('[data-tab=mine]').click()
  assert.equal(await find('.stickers [data-sticker]').count(), 4)
}

await go('chat/home')
await runSteps([setApi, quote, far, autoMemory, history, hisStars, groupQuote, stickers, manage], 'talk ok')
