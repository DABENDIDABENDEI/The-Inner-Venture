// 備份與還原：一台裝置存好東西、下載備份，另一台還原後逐筆比對；再試退回、只還原一部分、壞檔、舊格式。不會連到真的服務。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { tinyGif, openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const [old, fresh] = await Promise.all([openWithFakeApi(base), openWithFakeApi(base)])
const files = {}

/** 這台裝置上的全部內容：圖片換成大小、類型和指紋，才能比對。 */
const dump = (page) => page.evaluate(async () => {
  const db = await new Promise((ok, no) => { const q = indexedDB.open('baby-content'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) })
  const store = db.transaction('records').objectStore('records')
  const [keys, values] = await Promise.all([store.getAllKeys(), store.getAll()].map((q) => new Promise((ok) => { q.onsuccess = () => ok(q.result) })))
  db.close()
  const content = {}
  for (const [i, key] of keys.entries()) {
    const v = values[i]
    if (key.startsWith('undo')) continue
    content[key] = v.blob ? { refs: v.refs, type: v.blob.type, hash: [...new Uint8Array(await crypto.subtle.digest('SHA-256', await v.blob.arrayBuffer()))].join() } : v
  }
  const settings = Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('baby:') && !['baby:backup.last', 'baby:api.log', 'baby:app.errors', 'baby:pomodoro.timer', 'baby:music.login', 'baby:music.device', 'baby:music.at', 'baby:backup.auto', 'baby:backup.marks', 'baby:backup.github', 'baby:backup.device', 'baby:backup.seen', 'baby:calendar.reminded', 'baby:lock.tries', 'baby:lock.reset', 'baby:lock.code', 'baby:notify.system'].includes(k)))
  return { content, settings, undo: keys.filter((k) => k.startsWith('undo')).length }
})
const setKey = ({ page }, key) => page.evaluate((k) => localStorage.setItem('baby:api.profiles', localStorage.getItem('baby:api.profiles').replace(/"apiKey":"[^"]*"/, `"apiKey":"${k}"`)), key)
const openPage = async ({ page }) => { await page.goto(`${base}#/settings/backup`); await page.reload(); await page.locator('[data-act=export]').waitFor() }
async function save({ page }, { images = true, secrets = false } = {}) {
  await openPage({ page })
  if (!images) await page.getByRole('switch', { name: '包含图片' }).click()
  if (secrets) await page.getByRole('switch', { name: '包含 API 密钥' }).click()
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act=export]').click()])
  assert.match(file.suggestedFilename(), /^baby-backup-\d{8}-\d{4}\.zip$/)
  return readFile(await file.path())
}
async function choose({ page }, buffer) {
  await openPage({ page })
  await page.locator('input[type=file]').setInputFiles({ name: 'baby-backup.zip', mimeType: 'application/octet-stream', buffer })
}
async function confirm({ page }, off = []) {
  const sheet = page.locator('[data-part=sheet]')
  await sheet.waitFor()
  for (const id of off) await sheet.locator(`[data-item=${id}]`).getByRole('switch').click()
  await Promise.all([page.waitForEvent('load'), sheet.getByRole('button', { name: '还原', exact: true }).click()])
  await page.getByText('还原前的数据').waitFor()
}

async function fill() {
  const { page, answer, find, go, say, until, setApi } = old
  await go('chat/home')
  await setApi()
  await setKey(old, 'sk-old')
  await go('character/home')
  await find('[data-screen=character-list]').waitFor()
  await go('character/edit?id=c1')
  await find('main .field input').first().waitFor()
  await page.reload()
  await find('main .field input').first().fill('搬家的他')
  await find('input[type=file]').first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: await page.screenshot() })
  await find('.ava img, .ava [data-part=avatar]').first().waitFor()
  await page.waitForTimeout(400)
  await find('.save').click()
  await find('[data-screen=character-list]').waitFor()
  await go('chat/look?id=him')
  await find('.bottom .line').getByRole('tab', { name: '头像框' }).click()
  await find('.bottom input[type=file]').setInputFiles(tinyGif)
  await find('[data-set=mine-frame]').waitFor()
  await page.getByRole('button', { name: '保存', exact: true }).first().click()
  await page.getByRole('radio', { name: /仅此对话/ }).click()
  await find('[data-screen=chat-look]').waitFor({ state: 'detached' })
  answer.text = '记得带伞。'
  await go('chat/room?id=him')
  await say('要出门了')
  await until('记得带伞。')
  await go('space/home')
  await find('button.compose').click()
  await find('input[type=file][multiple]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 300 } }) })
  await find('.photos [data-part=photo]').waitFor()
  await page.getByRole('textbox', { name: '发布动态' }).fill('搬家前的最后一张')
  await page.getByRole('button', { name: '发布', exact: true }).click()
  await find('article').getByText('搬家前的最后一张').waitFor()
  await page.waitForTimeout(1500)
  // 自製的美化包：圖示和桌布的圖片要一起搬過去。
  await page.goto(`${base}#/beautify`)
  await find('[data-part=pack-new]').click()
  await find('[data-preset=pink]').click()
  await find('[data-part=pack-tabs] button').nth(2).click()
  await find('.fields .slot input').first().setInputFiles({ name: 'w.png', mimeType: 'image/png', buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 200, height: 200 } }) })
  await find('.fields .slot .mini').waitFor()
  await find('.show .name').fill('搬家的美化包')
  await find('[data-screen=pack-edit] [data-part=top-bar] .save').click()
  await find('[data-screen=theme-studio]').waitFor()
  // 其他每一張登記過的表都放一筆，確定沒有漏掉的。
  await page.evaluate(async () => {
    const { installed } = await import('/src/core/feature/index.ts')
    const db = await new Promise((ok) => { const q = indexedDB.open('baby-content'); q.onsuccess = () => ok(q.result) })
    const tx = db.transaction('records', 'readwrite')
    const store = tx.objectStore('records')
    store.getAllKeys().onsuccess = (e) => {
      const have = new Set(e.target.result.map((k) => k.split(':')[0]))
      for (const { name, backup } of installed.value.flatMap((f) => f.tables ?? [])) if (backup !== false && !have.has(name)) store.put([{ id: `probe-${name}`, text: '多行\n「字」' }], name)
    }
    await new Promise((ok) => { tx.oncomplete = ok })
    db.close()
  })
}
async function move() {
  files.full = await save(old)
  files.light = await save(old, { images: false })
  files.keys = await save(old, { secrets: true })
  // 密鑰要自己打開才會在檔案裡。
  assert.ok(!files.full.includes('sk-old') && !files.light.includes('sk-old') && files.keys.includes('sk-old'))
  assert.ok(files.light.length < files.full.length)
  const before = await dump(old.page)
  assert.ok(Object.keys(before.content).filter((k) => k.startsWith('image:')).length >= 2)
  await fresh.go('chat/home')
  await fresh.setApi()
  await setKey(fresh, 'sk-new')
  await fresh.go('character/home')
  await fresh.find('[data-screen=character-list]').waitFor()
  await fresh.go('character/edit?id=c2')
  await fresh.find('main .field input').first().waitFor()
  await fresh.page.reload()
  await fresh.find('main .field input').first().fill('新手机的人')
  await fresh.find('.save').click()
  await fresh.find('[data-screen=character-list]').waitFor()
  files.mine = await dump(fresh.page)
  await choose(fresh, files.full)
  const row = fresh.page.locator('[data-part=sheet] [data-item=character]')
  await row.getByText('备份：3 张角色卡').waitFor()
  await row.getByText('当前：3 张角色卡').waitFor()
  await fresh.page.locator('[data-part=sheet] [data-item=chat]').getByText(/备份：\d+ 段对话、\d+ 条消息/).waitFor()
  await fresh.page.locator('[data-part=sheet] [data-item=my_packs]').getByText('自制美化包').waitFor()
  await confirm(fresh)
  const after = await dump(fresh.page)
  assert.deepEqual(after.content, before.content)
  // 備份沒有密鑰，沿用這台裝置的；其他設定一樣。
  assert.match(after.settings['baby:api.profiles'], /sk-new/)
  const plain = ({ 'baby:api.profiles': _, ...rest }) => rest
  assert.deepEqual(plain(after.settings), plain(before.settings))
  await fresh.page.goto(`${base}#/beautify`)
  await fresh.page.locator('[data-place=home]').getByText('搬家的美化包').waitFor()
  await fresh.go('character/home')
  await fresh.page.getByText('搬家的他').first().waitFor()
  await fresh.go('chat/room?id=him')
  await fresh.until('记得带伞。')
  // 會動的頭像框搬過去還是 GIF。
  assert.ok(Object.values(after.content).some((v) => v?.type === 'image/gif'))
  await fresh.find('.log [data-side=me] .frame').first().waitFor()
}
async function undo() {
  const { page } = fresh
  await openPage(fresh)
  await page.getByRole('button', { name: '撤销还原' }).click()
  await Promise.all([page.waitForEvent('load'), page.locator('[data-part=dialog]').getByRole('button', { name: '撤销还原' }).click()])
  await page.locator('[data-act=export]').waitFor()
  assert.deepEqual(await dump(page), files.mine)
}
async function part() {
  const { page } = fresh
  await choose(fresh, files.keys)
  await confirm(fresh, ['character', 'settings'])
  const now = await dump(page)
  assert.deepEqual(now.content.characters, files.mine.content.characters)
  assert.deepEqual(now.settings, files.mine.settings)
  assert.ok(now.content['chat_messages:him'].some((m) => m.text === '记得带伞。'))
  // 只有空間的照片、聊天的頭像框、美化包的桌布；沒還原的角色卡用的頭像不會跟著進來。
  assert.equal(Object.keys(now.content).filter((k) => k.startsWith('image:')).length, 3)
  await choose(fresh, files.keys)
  await confirm(fresh)
  assert.match((await dump(page)).settings['baby:api.profiles'], /sk-old/)
  // 同一台裝置用沒有圖片的備份還原，原本的圖片還在。
  const whole = await dump(page)
  await choose(fresh, files.light)
  await page.getByText('此备份不含图片').waitFor()
  await confirm(fresh)
  assert.deepEqual((await dump(page)).content, whole.content)
  await page.getByRole('button', { name: '删除' }).click()
  await page.locator('[data-part=dialog]').getByRole('button', { name: '删除' }).click()
  await page.getByText('已删除').waitFor()
  assert.equal((await dump(page)).undo, 0)
}
async function bad() {
  const { page } = fresh
  const before = await dump(page)
  await choose(fresh, files.full.subarray(0, files.full.length - 400))
  await page.getByText('备份文件不完整').waitFor()
  await choose(fresh, Buffer.from('{"spec":"chara_card_v2"}'))
  await page.getByText('不是有效的 baby机 备份文件').waitFor()
  // 目錄還在、內容壞了：開始換之前就會發現。
  const broken = Buffer.from(files.full)
  broken[broken.indexOf('记得带伞')] ^= 1
  await choose(fresh, broken)
  await page.locator('[data-part=sheet]').getByRole('button', { name: '还原', exact: true }).click()
  await page.getByText('备份文件不完整').waitFor()
  assert.deepEqual(await dump(page), before)
  // 以前只有設定的備份檔。
  await choose(fresh, Buffer.from(JSON.stringify({ app: 'baby', format: 1, createdAt: 1, secrets: false, settings: { theme: 'dark' } })))
  await confirm(fresh)
  const after = await dump(page)
  assert.equal(after.settings['baby:theme'], '"dark"')
  assert.deepEqual(after.content, before.content)
}

let failed
await old.runSteps([fill, move], 'Backup, download and move to a new device passed').catch((err) => { failed = err })
if (failed) { await fresh.page.screenshot({ path: `${process.env.SHOT ?? 'check-failed.png'}.new.png` }); await fresh.page.context().browser().close(); throw failed }
await fresh.runSteps([undo, part, bad], 'Undo, partial restore, damaged and old backups passed')
