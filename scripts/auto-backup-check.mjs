// 自動備份：本機每天一份、GitHub 私人倉庫換手機、資料夾、出錯時怎麼說。GitHub 是假的（scripts/fake-github.mjs），不會連到真的服務。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'
import { fakeGithub, useFakeGithub } from './fake-github.mjs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const DAY = 86_400_000
const [old, fresh] = await Promise.all([openWithFakeApi(base), openWithFakeApi(base)])
const hub = fakeGithub()
await Promise.all([useFakeGithub(old.page, hub), useFakeGithub(fresh.page, hub)])

const setting = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(`baby:${k}`)), key)
const button = (page, name) => page.getByRole('button', { name, exact: true })
const toast = (page, text) => page.locator('[data-part=toast]').getByText(text).last().waitFor()
const openPage = async (page, path = 'settings/backup') => { await page.goto(`${base}#/${path}`); await page.reload(); await page.locator(`[data-screen=${path.replaceAll('/', '-')}]`).waitFor() }
const local = (page) => page.evaluate(async () => {
  const db = await new Promise((ok, no) => { const q = indexedDB.open('baby-device', 1); q.onupgradeneeded = () => q.result.createObjectStore('items'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) })
  const keys = await new Promise((ok) => { const q = db.transaction('items').objectStore('items').getAllKeys(); q.onsuccess = () => ok(q.result) })
  db.close()
  return keys.filter((k) => k.startsWith('backup/')).map((k) => Number(k.slice(7)))
})
async function write({ page }, text) {
  await page.goto(`${base}#/app/diary/home`)
  await page.evaluate(async (note) => {
    const db = await new Promise((ok) => { const q = indexedDB.open('baby-content'); q.onsuccess = () => ok(q.result) })
    const tx = db.transaction('records', 'readwrite')
    tx.objectStore('records').put([{ id: 'probe', text: note }], 'chat_folders')
    await new Promise((ok) => { tx.oncomplete = ok })
    db.close()
  }, text)
}
const note = (page) => page.evaluate(async () => {
  const db = await new Promise((ok) => { const q = indexedDB.open('baby-content'); q.onsuccess = () => ok(q.result) })
  const rows = await new Promise((ok) => { const q = db.transaction('records').objectStore('records').get('chat_folders'); q.onsuccess = () => ok(q.result) })
  db.close()
  return rows?.[0].text
})
/** 等 App 自己備份（打開後約 8 秒）。 */
const waitAuto = (page, place, after) => page.waitForFunction(([p, t]) => (JSON.parse(localStorage.getItem('baby:backup.marks') ?? '{}')[p]?.at ?? 0) > t, [place, after], { timeout: 20_000 })

/** 什麼都不用設定，打開就會在本機留一份；沒有變就不再存，刪掉後可以拿回來。 */
async function onThisDevice() {
  const { page } = old
  await old.go('character/home')
  await page.locator('[data-screen=character-list]').waitFor({ timeout: 20_000 })
  await old.go('character/edit?id=c1')
  await page.locator('main .field input').first().waitFor()
  await page.reload()
  await page.locator('main .field input').first().fill('备份前的名字')
  await page.locator('input[type=file]').first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 200, height: 200 } }) })
  await page.locator('.ava img, .ava [data-part=avatar]').first().waitFor()
  await page.waitForTimeout(300)
  await page.locator('.save').click()
  await page.locator('[data-screen=character-list]').waitFor()
  await write(old, '第一天')
  await waitAuto(page, 'local', 0)
  assert.equal((await local(page)).length, 1)
  await openPage(page)
  await page.locator('[data-place=local]').getByText('上次备份：刚刚').waitFor()
  await button(page, '立即备份').click()
  await toast(page, '备份完成')
  assert.equal((await local(page)).length, 1)
  await write(old, '误删了')
  await openPage(page)
  await button(page, '查看自动备份').click()
  await page.locator('[data-part=saved-backups] li').getByRole('button', { name: '还原', exact: true }).click()
  await page.locator('[data-part=sheet] [data-item=character]').waitFor()
  await Promise.all([page.waitForEvent('load'), page.locator('[data-part=sheet]').getByRole('button', { name: '还原', exact: true }).last().click()])
  await page.getByText('还原前的数据').waitFor()
  assert.equal(await note(page), '第一天')
  // 角色的頭像還在：備份裡沒有圖片，用的是這台裝置上原本的。
  await old.go('character/home')
  await page.getByText('备份前的名字').first().waitFor()
}

/** 連接 GitHub：公開的不收，私人的才上傳；內容和請求裡都沒有密鑰和令牌。 */
async function connect({ page }, token = hub.state.token) {
  if (!await page.locator('[data-screen=settings-backup-github]').count()) {
    await openPage(page)
    await page.locator('[data-place=github]').click()
  }
  await page.locator('form input').first().fill('https://github.com/me/phone')
  await page.locator('form input[type=password]').fill(token)
  await button(page, '连接').click()
}
async function toGithub() {
  const { page } = old
  await page.evaluate(() => localStorage.setItem('baby:api.profiles', JSON.stringify([{ id: 'p', name: 'x', provider: 'custom', endpoint: 'https://fake.test/v1', apiKey: 'sk-very-secret', model: 'm', params: {} }])))
  await connect(old, 'wrong')
  await page.getByText('令牌无效或已过期').waitFor()
  hub.state.private = false
  await connect(old)
  await page.getByText('此仓库是公开的').waitFor()
  assert.equal(await setting(page, 'backup.github'), null)
  assert.ok(hub.state.asked.every((x) => x.method === 'GET'))
  hub.state.private = true
  hub.state.empty = true
  await button(page, '连接').click()
  await toast(page, '已连接 GitHub')
  await page.locator('[data-screen=settings-backup]').waitFor()
  await page.locator('[data-place=github]').getByText('me/phone').waitFor()
  await button(page, '立即备份').click()
  await toast(page, '备份完成')
  const files = hub.files()
  assert.ok(files.some((x) => x.path.endsWith('/manifest.json')) && files.some((x) => x.path.includes('/media/')))
  for (const { path } of files) assert.ok(!/sk-very-secret|github_pat_test/.test(String(hub.read(path))), path)
  assert.ok(!JSON.stringify(hub.state.asked).includes('github_pat_test'))
}

/** 新手機：連同一個倉庫，會提醒有較新的備份，拿回來一模一樣。 */
async function newPhone() {
  const { page } = fresh
  await fresh.go('sms/home')
  await connect(fresh)
  await page.locator('[data-screen=settings-backup]').waitFor()
  await fresh.go('sms/home')
  await page.reload()
  await page.getByText(/有较新的备份/).first().waitFor({ timeout: 20_000 })
  await openPage(page)
  await button(page, '查看自动备份').click()
  const row = page.locator('[data-part=saved-backups] li[data-place=github][data-mine=false]')
  await row.first().waitFor()
  assert.equal(await row.count(), 1)
  await row.getByRole('button', { name: '还原', exact: true }).click()
  await page.locator('[data-part=sheet] [data-item=character]').waitFor()
  await Promise.all([page.waitForEvent('load'), page.locator('[data-part=sheet]').getByRole('button', { name: '还原', exact: true }).last().click()])
  await page.getByText('还原前的数据').waitFor()
  assert.equal(await note(page), '第一天')
  // 這台裝置自己的代號和連線還在，沒有被另一台的蓋掉。
  assert.notEqual(await setting(page, 'backup.device'), await setting(old.page, 'backup.device'))
  assert.equal((await setting(page, 'backup.github')).repo, 'me/phone')
  const pictures = (p) => p.evaluate(async () => {
    const db = await new Promise((ok) => { const q = indexedDB.open('baby-content'); q.onsuccess = () => ok(q.result) })
    const store = db.transaction('records').objectStore('records')
    const [keys, values] = await Promise.all([store.getAllKeys(), store.getAll()].map((q) => new Promise((ok) => { q.onsuccess = () => ok(q.result) })))
    db.close()
    return keys.flatMap((k, i) => (k.startsWith('image:') ? [`${k} ${values[i].blob.type} ${values[i].blob.size}`] : []))
  })
  assert.ok((await pictures(page)).length > 0)
  assert.deepEqual(await pictures(page), await pictures(old.page))
}

/** 隔天自動再備份一次；壞了會發短信，同一個問題只發一次；自檢也看得到。 */
async function everyDay() {
  const { page } = old
  const yesterday = () => page.evaluate((day) => {
    const marks = JSON.parse(localStorage.getItem('baby:backup.marks'))
    for (const m of Object.values(marks)) { m.at -= day; delete m.failedAt }
    localStorage.setItem('baby:backup.marks', JSON.stringify(marks))
  }, DAY)
  await write(old, '第二天')
  await yesterday()
  const start = Date.now()
  await page.reload()
  await waitAuto(page, 'github', start)
  assert.ok(hub.files().some((x) => /chat_folders/.test(x.path) && String(hub.read(x.path)).includes('第二天')))
  hub.state.token = 'revoked'
  const failing = async (text) => {
    await write(old, text)
    await yesterday()
    await page.goto(`${base}#/app/sms/home`)
    await page.reload()
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('baby:backup.marks')).github.failedAt, null, { timeout: 20_000 })
    await page.waitForTimeout(500)
  }
  await failing('第三天')
  assert.equal((await setting(page, 'backup.marks')).github.problem, 'auth')
  await failing('第四天')
  const chat = await page.evaluate(async () => {
    const db = await new Promise((ok) => { const q = indexedDB.open('baby-content'); q.onsuccess = () => ok(q.result) })
    const store = db.transaction('records').objectStore('records')
    const [keys, values] = await Promise.all([store.getAllKeys(), store.getAll()].map((q) => new Promise((ok) => { q.onsuccess = () => ok(q.result) })))
    db.close()
    return keys.flatMap((k, i) => (/^sms_messages/.test(k) ? values[i] : [])).filter((m) => /自动备份失败/.test(JSON.stringify(m))).length
  })
  assert.equal(chat, 1)
  await page.goto(`${base}#/help?tab=check`)
  await page.getByText('自动备份失败（GitHub 私有仓库）：令牌无效或已过期').first().waitFor()
  hub.state.token = 'github_pat_test'
}

/** 資料夾：用瀏覽器自己的檔案區代替真的資料夾。只清自己的檔案。 */
async function toFolder() {
  const { page } = old
  await page.addInitScript(() => {
    window.showDirectoryPicker = async () => {
      const root = await navigator.storage.getDirectory()
      return root.getDirectoryHandle('我的备份', { create: true })
    }
    FileSystemHandle.prototype.queryPermission = async () => window.name === 'denied' ? 'prompt' : 'granted'
    FileSystemHandle.prototype.requestPermission = async () => { window.name = ''; return 'granted' }
  })
  await openPage(page)
  await page.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('我的备份', { create: true })
    const me = JSON.parse(localStorage.getItem('baby:backup.device'))
    for (const name of ['照片.txt', 'baby-backup-20260101-0101.zip', ...[1, 2, 3, 4, 5, 6].map((n) => `baby-auto-${me}-2026010${n}-0101.zip`), 'baby-auto-iPad-0a1b2c-20260101-0101.zip']) {
      const out = await (await dir.getFileHandle(name, { create: true })).createWritable()
      await out.write('x')
      await out.close()
    }
  })
  await page.getByRole('switch', { name: '文件夹', exact: true }).click()
  await toast(page, '备份完成')
  await page.locator('[data-place=folder]').getByText('我的备份').waitFor()
  const names = await page.evaluate(async () => {
    const out = []
    for await (const x of (await (await navigator.storage.getDirectory()).getDirectoryHandle('我的备份')).keys()) out.push(x)
    return out.sort()
  })
  assert.equal(names.filter((x) => x.startsWith('baby-auto-') && !x.includes('iPad')).length, 5)
  assert.ok(['照片.txt', 'baby-backup-20260101-0101.zip', 'baby-auto-iPad-0a1b2c-20260101-0101.zip'].every((x) => names.includes(x)))
  // 瀏覽器要重新授權時，按一下就好。
  await page.evaluate(() => { window.name = 'denied' })
  await button(page, '立即备份').click()
  await toast(page, '需要重新允许访问文件夹')
  await button(page, '重新允许').click()
  await toast(page, '备份完成')
}

/** 刪一份、中斷 GitHub（倉庫裡的不動）、關掉自動備份、刪除所有資料。 */
async function clean() {
  const { page } = old
  await button(page, '查看自动备份').click()
  const rows = page.locator('[data-part=saved-backups] li[data-place=github]')
  await rows.first().waitFor()
  const n = await rows.count()
  await rows.first().locator('.drop').click()
  await page.locator('[role=alertdialog]').getByRole('button').last().click()
  await toast(page, '已删除')
  assert.equal(await rows.count(), n - 1)
  await button(page, '关闭').click()
  await page.locator('[data-part=saved-backups]').waitFor({ state: 'detached' })
  const kept = hub.files().length
  await openPage(page, 'settings/backup/github')
  await page.locator('[data-act=leave]').click()
  await page.locator('[role=alertdialog]').getByRole('button').last().click()
  await page.locator('form input[type=password]').waitFor()
  assert.equal((await setting(page, 'backup.github')).token, '')
  assert.equal(hub.files().length, kept)
  await page.goto(`${base}#/settings/storage`)
  await page.getByText('删除所有数据', { exact: true }).click()
  await page.locator('[role=alertdialog]').getByRole('button').last().click()
  await page.waitForTimeout(400)
  await Promise.all([page.waitForEvent('load'), page.locator('[role=alertdialog]').getByRole('button').last().click()])
  assert.deepEqual(await local(page), [])
}

await old.runSteps([onThisDevice, toGithub, newPhone, everyDay, toFolder, clean], 'auto backup check passed').finally(() => fresh.page.context().browser().close())
