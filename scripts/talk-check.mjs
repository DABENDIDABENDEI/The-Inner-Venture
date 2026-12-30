// 聊天補強的整條路：引用、表情包、自動整理記憶、收藏和查找。用假的 API，不會連到真的服務。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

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

await go('chat/home')
await runSteps([setApi, quote, far, groupQuote], 'talk ok')
