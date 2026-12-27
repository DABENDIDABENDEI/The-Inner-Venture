// 返回：從哪裡進來就回到哪裡。一路點進去再一路返回，每一頁都要對得上；刪掉的頁要跳過，分頁和捲動位置要還在。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const base = process.argv[2] ?? 'http://localhost:5173/'

const go = (path) => `a[href="#/app/${path}"]`
/** 每一條：從桌面開始，照順序點。 */
const walks = [
  ['設置進世界書、提示詞', ['a[href="#/settings"]', go('worldbook/home'), 'main .card a', '.manage']],
  ['設置進提示詞', ['a[href="#/settings"]', go('prompts/home'), go('prompts/texts')]],
  ['對話進角色卡、手機', [go('chat/home'), '.list a[href*="id=him"]', '.info', 'main a[href*="character/edit"]', 'main a[href*="his-phone"]']],
  ['對話進角色空間', [go('chat/home'), '.list a[href*="id=him"]', '.info', 'main a[href*="space/person"]', 'main a[href*="space/post"]']],
  ['角色卡進聊天', [go('character/home'), 'main a[href*="edit?id=c1"]', 'main a[href*="chat/room"]']],
  ['商城打開 App', [go('store/home'), 'main a[href*="item?id=music"]', 'main a[href*="music/"]']],
  ['桌面組件進遊戲', [go('games/guess')]],
]

async function open() {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => { localStorage.setItem('baby:lock.enabled', 'false'); localStorage.setItem('baby:locale', '"zh-CN"') })
  await page.goto(`${base}#/`)
  await page.locator('[data-screen=home] [data-part=dock]').waitFor()
  const at = () => page.evaluate(() => decodeURIComponent(location.hash.slice(1)))
  const settle = async (from) => { await page.waitForFunction((x) => decodeURIComponent(location.hash.slice(1)) !== x, from); await page.waitForTimeout(280) }
  const move = async (act) => { const from = await at(); await act(); await settle(from) }
  const tap = (selector) => move(() => page.locator(`.view > :not(.host) ${selector}, [data-screen=home] ${selector}`).first().click())
  const push = (path) => move(() => page.evaluate((p) => document.querySelector('#app').__vue_app__.config.globalProperties.$router.push(p), path))
  const back = () => move(() => page.locator('[data-back]').first().click())
  const done = async (name) => { assert.deepEqual(errors, [], name); await page.context().close(); console.log(name, 'passed') }
  return { page, at, tap, push, back, done, find: (s) => page.locator(s) }
}

async function walk([name, steps]) {
  const { at, tap, back, done } = await open()
  const seen = [await at()]
  for (const step of steps) { await tap(step); seen.push(await at()) }
  while (seen.length > 1) { seen.pop(); await back(); assert.equal(await at(), seen.at(-1), name) }
  await done(name)
}

/** 桌面的隨筆 → 保存 → 回桌面；空白的不能存。 */
async function saving() {
  const { page, at, tap, push, find, done } = await open()
  await tap('a[href*="notes/edit"]')
  await find('input.title').fill('换个标题')
  await tap('main .save')
  assert.equal(await at(), '/')
  await push('/app/notes/edit')
  await find('main .save').click()
  await page.getByText('请填写标题或内容').waitFor()
  assert.equal(await at(), '/app/notes/edit')
  await done('保存後返回')
}
/** 刪掉以後，和它有關的頁都跳過。 */
async function removing() {
  const { page, at, tap, push, find, done } = await open()
  await push('/app/space/home?tab=me')
  await tap('main a[href*="space/post"]')
  await find('main .more').first().click()
  await find('[data-act=remove]').click()
  await Promise.all([page.waitForURL(/space\/home/), find('[role=alertdialog] [data-role=danger], [data-part=dialog] [data-role=danger]').first().click()])
  assert.equal(await at(), '/app/space/home?tab=me')
  await push('/app/chat/home')
  await tap('.list a[href*="id=him"]')
  await tap('.info')
  await tap('main a[href*="character/edit"]')
  await find('.end button').click()
  await Promise.all([page.waitForURL(/chat\/home/), page.getByRole('button', { name: /聊天记录|对话/ }).last().click()])
  assert.equal(await at(), '/app/chat/home')
  assert.equal(await find('.list a[href*="id=him"]').count(), 0)
  await done('刪除後返回')
}
/** 沒存就點連結走：保存或不保存都要去到那裡，返回再回到角色卡。 */
async function unsaved() {
  const { at, tap, push, back, find, page, done } = await open()
  await push('/app/character/home')
  await tap('main a[href*="edit?id=c1"]')
  const card = await at()
  for (const name of ['不保存', '保存']) {
    await find('main .field input').first().fill('小雨')
    await find('main a[href*="chat/room"]').click()
    await Promise.all([page.waitForURL(/chat\/room/), find('[role=alertdialog]').getByRole('button', { name, exact: true }).click()])
    await page.waitForTimeout(300)
    await back()
    assert.equal(await at(), card, name)
  }
  assert.equal(await find('main .field input').first().inputValue(), '小雨')
  await back()
  assert.equal(await at(), '/app/character/home')
  await done('未保存時點連結')
}
/** 返回時還在原本的分頁和位置；重新點進來就從頭開始。 */
async function keeping() {
  const { page, tap, push, back, find, done } = await open()
  const main = () => find('main').first()
  await push('/settings')
  await main().evaluate((el) => { el.scrollTop = 260 })
  const top = await main().evaluate((el) => el.scrollTop)
  assert.ok(top > 0)
  await push('/app/prompts/home')
  await back()
  await page.waitForFunction((y) => document.querySelector('main').scrollTop === y, top)
  await back()
  await tap('a[href="#/settings"]')
  assert.equal(await main().evaluate((el) => el.scrollTop), 0)
  await push('/app/store/home')
  await page.getByRole('tab').nth(1).click()
  await tap('main a[href*="store/item"]')
  await back()
  assert.equal(await page.getByRole('tab').nth(1).getAttribute('aria-selected'), 'true')
  await done('分頁和捲動位置')
}
/** 切分頁或從角色卡開聊天時網址會被換掉，捲動位置也要記得。 */
async function replaced() {
  const { page, tap, push, back, find, done } = await open()
  await push('/app/space/home')
  await page.getByRole('tab', { name: '广场' }).click()
  await page.waitForURL(/tab=square/)
  await page.waitForTimeout(300)
  const top = await find('main').first().evaluate((el) => { el.scrollTop = 420; return el.scrollTop })
  assert.ok(top > 0)
  await push('/app/space/person?c=c1')
  await back()
  await page.waitForFunction((y) => document.querySelector('main').scrollTop === y, top)
  await done('換過網址的頁')
}
/** 倒數在離開以後接著走；組件的「休息」真的是休息。 */
async function pomodoro() {
  const { page, tap, back, find, done } = await open()
  const left = async () => { const [m, s] = (await find('.disc .time').innerText()).split(':').map(Number); return m * 60 + s }
  await tap('a[href*="pomodoro/home?mode=focus"]')
  await page.waitForTimeout(1800)
  const before = await left()
  assert.ok(before < 25 * 60)
  await back()
  await page.waitForTimeout(900)
  await tap('a[href*="pomodoro/home?mode=focus"]')
  assert.ok(await left() < before)
  await back()
  await tap('a[href*="pomodoro/home?mode=rest"]')
  await page.getByText('休息中').waitFor()
  assert.ok(await left() <= 5 * 60)
  await done('番茄鐘')
}
/** 很長的對話：一開始只畫最後一段，往上翻不會跳，看完聊天資訊回來還在原位。 */
async function longChat() {
  const { page, tap, push, back, find, done } = await open()
  await push('/app/chat/home')
  await page.evaluate(async () => {
    const db = await new Promise((r) => { const q = indexedDB.open('baby-content'); q.onsuccess = () => r(q.result) })
    const rows = Array.from({ length: 400 }, (_, i) => ({ id: `m${i}`, from: i % 3 ? 'them' : 'me', text: `第${i}句${'水母'.repeat(i % 23)}`, at: Date.now() - (400 - i) * 180_000, state: 'read' }))
    await new Promise((r) => { const tx = db.transaction('records', 'readwrite'); tx.objectStore('records').put(rows, 'chat_messages:him'); tx.oncomplete = r })
    db.close()
  })
  const view = () => page.evaluate(() => {
    const log = document.querySelector('.log')
    const rows = [...log.querySelectorAll('[data-message]')]
    const row = rows.find((x) => x.getBoundingClientRect().bottom > 160)
    return { gap: Math.round(log.scrollHeight - log.scrollTop - log.clientHeight), count: rows.length, id: row.dataset.message, y: Math.round(row.getBoundingClientRect().top) }
  })
  await tap('.list a[href*="id=him"]')
  await find('[data-message=m399]').waitFor()
  const first = await view()
  assert.equal(first.gap, 0)
  assert.ok(first.count < 100, `一開始畫了 ${first.count} 則`)
  await page.mouse.move(200, 400)
  for (let i = 0; i < 20; i++) {
    const { id, y } = await view()
    await page.mouse.wheel(0, -350)
    await page.waitForTimeout(80)
    const now = await find(`[data-message=${id}]`).evaluate((el) => Math.round(el.getBoundingClientRect().top))
    assert.ok(Math.abs(now - y - 350) <= 2, `${id} 跳了 ${now - y}`)
  }
  const reading = await view()
  assert.ok(reading.count > first.count)
  await tap('.info')
  await back()
  await find('.log').waitFor()
  assert.deepEqual(await view(), reading)
  await done('長對話')
}

const jobs = [...walks.map((w) => () => walk(w)), saving, removing, unsaved, keeping, replaced, pomodoro, longChat]
const failed = []
await Promise.all(Array.from({ length: 4 }, async () => {
  while (jobs.length) { const job = jobs.shift(); await job().catch((err) => failed.push(err)) }
}))
await browser.close()
if (failed.length) { failed.forEach((err) => console.error(err)); process.exit(1) }
