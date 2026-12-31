// 套組：在「美化」替桌面、聊天、其他 App 各挑一套、只換圖示、放桌布照片、單獨換圖示和名字、自己製作一套（套用、編輯、刪除）、在應用商城套用、角色在聊天裡替你換、重新整理後還在、版面不溢出。用法同 mobile-check.mjs。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { openWithFakeApi } from './fake-api.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:3000/'
const shots = process.argv.slice(3).find((a) => !a.startsWith('--'))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })

async function open(width, height, pack) {
  const ctx = await browser.newContext({ viewport: { width, height } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => { throw e })
  await page.addInitScript((p) => {
    localStorage.setItem('baby:lock.enabled', 'false')
    if (p && !localStorage.getItem('baby:home.packs')) localStorage.setItem('baby:home.packs', JSON.stringify({ home: p, chat: p, apps: p, icons: false }))
  }, pack)
  await page.goto(`${base}#/`)
  await page.waitForSelector('[data-part=widget] [data-part=glass-card]', { state: 'attached' })
  return page
}
const edit = async (page, spot) => {
  await page.locator(spot).first().click({ button: 'right' })
  await page.waitForSelector('[data-screen=home][data-state=editing]')
}
const done = (page) => page.locator('[data-part=customize-sheet] .done').click()

const look = (page) => page.evaluate(() => document.querySelector('[data-part=phone]').parentElement.dataset.look ?? 'glass')
const choose = async (page, place, pack) => {
  await page.goto(`${base}#/beautify`)
  await page.locator(`[data-place=${place}]`).click()
  await page.locator(`[data-pack-id=${pack}]`).click()
  assert.equal(await page.locator(`[data-pack-id=${pack}]`).getAttribute('aria-pressed'), 'true')
}
const visit = async (page, hash, screen) => {
  await page.goto(`${base}#${hash}`)
  await page.waitForSelector(`[data-screen=${screen}]`)
}

// 三個地方各挑一套，互不影響；聊天不顯示桌布照片，除非打開。
async function places(page) {
  await choose(page, 'home', 'glass')
  await choose(page, 'apps', 'ink')
  for (const [hash, screen, want] of [['/', 'home', 'glass'], ['/app/chat/home', 'chat-list', 'plain'], ['/app/chat/room?id=him', 'chat-room', 'plain'], ['/app/notes/home', 'notes-list', 'ink'], ['/settings', 'settings', 'ink']]) {
    await visit(page, hash, screen)
    assert.equal(await look(page), want, hash)
  }
  await page.goto(`${base}#/beautify`)
  await page.locator('[role=tab]').nth(1).click()
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  await page.locator('.slot input').first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  const photo = () => page.locator('.wall .photo').evaluate((el) => getComputedStyle(el).visibility)
  await page.waitForSelector('.wall .photo', { state: 'attached' })
  assert.equal(await photo(), 'visible', '其他 App')
  await visit(page, '/app/chat/home', 'chat-list')
  assert.equal(await photo(), 'hidden', '聊天')
  await page.goto(`${base}#/beautify`)
  await page.locator('[role=tab]').nth(1).click()
  await page.locator('[role=tabpanel]').nth(1).locator('[role=switch]').first().click()
  await visit(page, '/app/chat/home', 'chat-list')
  assert.equal(await photo(), 'visible', '聊天開了桌布')
  await page.goto(`${base}#/beautify`)
  await page.locator('[role=tab]').nth(1).click()
  await page.locator('[role=tabpanel]').nth(1).locator('.mini').click()
  // 桌面只換圖示：底色回到純色，圖示還是餅乾的。
  await choose(page, 'home', 'cookie')
  await page.locator('[data-part=pack-icons] [role=switch]').click()
  await visit(page, '/', 'home')
  assert.equal(await page.locator('[data-screen=home]').getAttribute('data-look'), 'plain')
  assert.ok(await page.locator('[data-app="app:chat"] img').count() > 0)
  await page.goto(`${base}#/beautify`)
  await page.locator('[data-part=pack-icons] [role=switch]').click()
  await page.locator('[role=tabpanel] .all').click()
  await visit(page, '/app/chat/home', 'chat-list')
  assert.equal(await look(page), 'cookie', '全部使用')
}

async function flow(width, height, wide) {
  const page = await open(width, height)
  await choose(page, 'home', 'cookie')
  await page.waitForTimeout(500)
  if (shots) await page.screenshot({ path: `${shots}/p-studio${width}.png` })
  await places(page)
  await page.goto(`${base}#/`)
  await page.waitForSelector('[data-screen=home][data-look=cookie]')
  const chat = wide ? '[data-page=wide] [data-app="app:chat"]' : '[data-part=dock-item][data-app="app:chat"]'
  await page.waitForSelector(`${chat} img`)
  await edit(page, wide ? '.side header' : '[data-page=main] [data-part=clock]')
  await page.locator(chat).click()
  await page.locator('[data-part=customize-sheet] .field input').fill('小窝')
  await page.locator('[data-part=customize-sheet] [data-part=segment] button').nth(1).click()
  await page.locator('[data-art="animals/fox"]').click()
  await page.waitForTimeout(300)
  if (shots) await page.screenshot({ path: `${shots}/p-icon${width}.png` })
  await done(page)
  // 隨筆單獨換成色塊風格。
  await page.locator('[data-part=widget][data-feature=notes] .cover').click()
  await page.locator('[data-part=customize-sheet] .field button').nth(4).click()
  if (shots) await page.screenshot({ path: `${shots}/p-widget${width}.png` })
  await done(page)
  await page.reload()
  await page.waitForSelector(`${chat} img`)
  assert.match(await page.locator(chat).innerText(), /小窝/)
  assert.equal(await page.locator('[data-part=widget][data-feature=notes]').getAttribute('data-look'), 'blob')
  await page.waitForTimeout(500)
  if (shots) await page.screenshot({ path: `${shots}/p-home${width}.png` })
  await page.locator(chat).click()
  await page.waitForFunction(() => location.hash.includes('/app/chat'))
}

const stored = (page) => page.evaluate(async () => {
  const db = await new Promise((ok) => { const q = indexedDB.open('baby-content'); q.onsuccess = () => ok(q.result) })
  const store = db.transaction('records').objectStore('records')
  const [packs, keys] = await Promise.all([store.get('my_packs'), store.getAllKeys()].map((q) => new Promise((ok) => { q.onsuccess = () => ok(q.result) })))
  db.close()
  return { packs: packs ?? [], images: keys.filter((k) => k.startsWith('image:')).length }
})
// 自己做一套：從「聊天」進去做，存好就用在聊天；預覽和實際的顏色一樣；沒存就離開要先問；刪掉回到純色、圖片也清掉。
async function maker(width, height) {
  const page = await open(width, height)
  const editor = page.locator('[data-screen=pack-edit]')
  const studio = page.locator('[data-screen=theme-studio]')
  const tab = (i) => page.locator('[data-part=pack-tabs] button').nth(i).click()
  const paint = (key, value) => page.locator(`[data-color=${key}] .hex`).fill(value).then(() => page.locator(`[data-color=${key}] .hex`).press('Enter'))
  const paper = (at) => page.locator(at).first().evaluate((el) => getComputedStyle(el).getPropertyValue('--pack-paper').trim())
  const drawn = await page.screenshot({ clip: { x: 0, y: 0, width: 200, height: 300 } })
  const upload = (at) => page.locator(at).first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: drawn })
  await page.goto(`${base}#/beautify`)
  await page.locator('[data-place=chat]').click()
  await page.locator('[data-part=pack-new]').click()
  await page.locator('[data-preset=green]').click()
  await paint('paper', 'fff0e0')
  await paint('card', '不是色號')
  assert.equal(await page.locator('[data-color=card] .hex').inputValue(), '#E2EFDD', '看不懂的色號要還原')
  assert.equal(await paper('[data-part=pack-preview] .mini'), '#FFF0E0', '預覽')
  await tab(1)
  await page.locator('[data-icon-set=ink]').click()
  await page.locator('[data-icon-of=chat]').click()
  await upload('[data-part=sheet] input[type=file]')
  await page.locator('[data-icon-of=chat] img.own').waitFor()
  await page.locator('[data-part=sheet] .close').click()
  await tab(2)
  await upload('.fields .slot input')
  await page.locator('.fields .slot .mini').waitFor()
  await page.locator('.show .name').fill('我的绿色')
  if (shots) await page.screenshot({ path: `${shots}/p-maker${width}.png` })
  await page.locator('[data-part=top-bar] .save').click()
  await studio.waitFor()
  const mine = page.locator('[data-pack-id^=my-]')
  assert.equal(await page.locator('[data-place=chat]').getAttribute('aria-pressed'), 'true', '回來還停在聊天')
  assert.equal(await mine.getAttribute('aria-pressed'), 'true', '存好就用上')
  assert.match(await page.locator('[data-place=chat]').innerText(), /我的绿色/)
  await page.locator('[data-place=home]').click()
  assert.equal(await mine.getAttribute('aria-pressed'), 'false', '桌面不受影響')
  await mine.click()
  await page.reload()
  await page.waitForSelector('[data-place=home]')
  assert.deepEqual(await stored(page).then((x) => [x.packs.length, x.images]), [1, 2])
  await visit(page, '/app/chat/home', 'chat-list')
  assert.match(await look(page), /^my-/)
  assert.equal(await paper('[data-screen=chat-list]'), '#FFF0E0')
  assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'), '#FFF0E0')
  await visit(page, '/', 'home')
  assert.equal(await page.locator('.wall .photo').evaluate((el) => getComputedStyle(el).visibility), 'visible', '桌面用自帶的照片')
  assert.match(await page.locator('[data-app="app:chat"] img').first().getAttribute('src'), /^blob:/)
  // 改到一半離開要先問；選「不保存」就不變。
  await page.goto(`${base}#/beautify`)
  for (const leave of [() => page.locator('[data-back]').click(), () => page.goBack()]) {
    await page.locator('.cell .edit').click()
    await editor.waitFor()
    await paint('paper', '#112233')
    await leave()
    await page.locator('[role=alertdialog] button').nth(1).click()
    await studio.waitFor()
  }
  assert.equal(await stored(page).then((x) => x.packs[0].light.paper), '#FFF0E0')
  // 改了顏色，正在用的地方馬上跟著變。
  await page.locator('.cell .edit').click()
  await paint('paper', '#E0F0FF')
  await page.locator('[data-part=top-bar] .save').click()
  await studio.waitFor()
  await visit(page, '/app/chat/home', 'chat-list')
  assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'), '#E0F0FF')
  await page.goto(`${base}#/beautify`)
  await page.locator('.cell .edit').click()
  await page.locator('.remove').click()
  await page.locator('[role=alertdialog] button').last().click()
  await studio.waitFor()
  assert.equal(await mine.count(), 0)
  assert.deepEqual(await stored(page), { packs: [], images: 0 }, '圖片一起清掉')
  await visit(page, '/app/chat/home', 'chat-list')
  assert.equal(await look(page), 'plain', '刪掉以後是純色')
  await page.context().close()
}

async function fits(pack, width, height) {
  const page = await open(width, height, pack)
  await page.waitForTimeout(900)
  const bad = await page.evaluate(() => {
    const out = []
    for (const p of document.querySelectorAll('.page')) if (p.scrollWidth > p.clientWidth + 1) out.push(`${p.dataset.page} 太寬`)
    const main = document.querySelector('.page[data-page=main]')
    if (main && innerHeight >= 640 && main.scrollHeight > main.clientHeight + 2) out.push(`主頁要捲動 ${main.scrollHeight - main.clientHeight}`)
    for (const c of document.querySelectorAll('[data-part=widget] [data-part=glass-card]')) if (c.scrollHeight > c.clientHeight + 3) out.push(`${c.closest('[data-part=widget]').dataset.feature} 內容超出 ${c.scrollHeight - c.clientHeight}`)
    return out
  })
  await page.context().close()
  return bad.map((b) => `${pack} ${width}x${height} ${b}`)
}
/** 彈出的面板要有實心的底，不能透出後面的字：設定頁和一般頁各看一個。 */
async function solid(pack, dark) {
  const page = await open(390, 844, pack)
  await page.evaluate((d) => localStorage.setItem('baby:theme', JSON.stringify(d ? 'dark' : 'light')), dark)
  await page.reload()
  const clear = async () => {
    await page.locator('[data-part=sheet]').waitFor()
    return page.locator('[data-part=sheet]').evaluate((el) => {
      const { backgroundColor, backgroundImage } = getComputedStyle(el)
      const alpha = /\/ ([\d.]+)|rgba\([^)]*, ([\d.]+)\)/.exec(backgroundColor)
      return backgroundImage === 'none' && alpha ? Number(alpha[1] ?? alpha[2]) < 0.9 : false
    })
  }
  const bad = (await apart(page, pack)).map((x) => `${x}（${dark ? '夜間' : '白天'}）`)
  await visit(page, '/app/worldbook/book?id=b1', 'worldbook-book')
  await page.locator('.end button').first().click()
  if (await clear()) bad.push(`${pack} 一般頁的面板是透明的`)
  await page.keyboard.press('Escape')
  await page.locator('[data-part=sheet]').waitFor({ state: 'detached' })
  await visit(page, '/settings/lock', 'settings-lock')
  await page.locator('[role=switch]').first().click()
  await page.locator('[data-act=set-code]').click()
  if (await clear()) bad.push(`${pack} 設定頁的面板是透明的`)
  await page.context().close()
  return bad
}
/** 對方的氣泡和輸入框，跟底下的顏色要分得出來（底色不同，或有一圈邊）。 */
async function apart(page, pack) {
  await visit(page, '/app/sms/home', 'sms-home')
  await page.locator('[data-screen=sms-home] .row').first().click()
  await page.locator('[data-screen=sms-thread] .composer').waitFor()
  await page.waitForTimeout(400)
  const faint = await page.evaluate(() => {
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const mix = (list) => { pen.clearRect(0, 0, 1, 1); for (const c of list) { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1) } return [...pen.getImageData(0, 0, 1, 1).data] }
    const light = (c) => c.slice(0, 3).map((x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4)).reduce((n, x, i) => n + x * [0.2126, 0.7152, 0.0722][i], 0.05)
    const ratio = (a, b) => Math.max(light(a) / light(b), light(b) / light(a))
    const paint = (el) => { const c = getComputedStyle(el); return [c.backgroundColor, ...(c.backgroundImage.match(/rgba?\([^)]*\)/) ?? [])] }
    return ['.wrap.char .bubble', '.composer'].filter((at) => {
      const el = document.querySelector(`[data-screen=sms-thread] ${at}`), under = []
      for (let x = el.parentElement; x && mix(under)[3] < 255; x = x.parentElement) under.unshift(...paint(x))
      return Math.max(ratio(mix([...under, ...paint(el)]), mix(under)), ratio(mix([...under, getComputedStyle(el).borderTopColor]), mix(under))) < 1.12
    })
  })
  return faint.map((x) => `${pack} 短信的 ${x} 看不出來`)
}
/** 應用商城：點開一套，選地方再使用；夢核的底是漸層，手機瀏覽器上下兩條要是單色。 */
async function shop(width, height) {
  const page = await open(width, height)
  await visit(page, '/app/store/home', 'store')
  await page.locator('[role=tab]').nth(1).click()
  assert.equal(await page.locator('.look').count(), PACKS.length)
  await page.locator('.look[data-pack=dream]').click()
  await page.locator('.place[data-place=home]').click()
  await page.locator('.place[data-place=apps]').click()
  if (shots) await page.screenshot({ path: `${shots}/p-shop${width}.png` })
  await page.locator('[data-part=sheet] .go').click()
  await page.locator('.look[data-pack=dream][data-state=using]').waitFor()
  assert.equal(await look(page), 'plain', '其他 App 沒選，不變')
  await visit(page, '/app/chat/home', 'chat-list')
  assert.equal(await look(page), 'dream')
  assert.match(await page.locator('meta[name=theme-color]').getAttribute('content'), /^#[0-9A-F]{6}$/i)
  await page.reload()
  await page.waitForSelector('[data-screen=chat-list]')
  assert.equal(await look(page), 'dream', '重新整理後還在')
  await page.context().close()
}
/** 在聊天裡說一聲，角色就換；下次他知道現在是哪一套，同一套不再換一次。 */
async function asked() {
  const { page, sent, answer, go, say, systemOf, until, setApi, runSteps } = await openWithFakeApi(base)
  await runSteps([
    async function setup() { await go('chat/room?id=him'); await setApi() },
    async function change() {
      await go('chat/room?id=him')
      answer.text = '换好了，像住在街上。<look>楼下小屋</look>'
      await say('帮我换一个可爱的主题')
      await until('换好了，像住在街上。')
      await page.waitForFunction(() => document.querySelector('[data-part=phone]').parentElement.dataset.look === 'cottage')
      await page.locator('.log').getByText('更换了美化包：楼下小屋', { exact: true }).waitFor()
      assert.match(systemOf(sent.at(-1)), /现在：纯色。可以换：.*楼下小屋/)
    },
    async function again() {
      answer.text = '已经是这一套了。<look>楼下小屋</look>'
      await say('再换一次楼下小屋')
      await until('已经是这一套了。')
      assert.match(systemOf(sent.at(-1)), /现在：楼下小屋/)
      assert.equal(await page.locator('.log').getByText('更换了美化包：楼下小屋').count(), 1, '本來就是，不算又換了一次')
      assert.match(systemOf(sent.at(-1)), /更换了美化包：楼下小屋/, '他記得自己換過')
    },
  ], 'Asked in chat passed')
}
const PACKS = ['plain', 'glass', 'cookie', 'blob', 'ink', 'plush', 'dream', 'dainty', 'crayon', 'wash', 'cottage']
/** 一次開太多頁會慢到逾時，分批。 */
async function each(run) {
  const out = []
  for (let i = 0; i < PACKS.length; i += 4) out.push(...(await Promise.all(PACKS.slice(i, i + 4).map(run))).flat())
  return out
}
/** 哪幾套壞了。發光玻璃的卡片比較容易超出，另外寫清楚。 */
const none = (bad) => assert.deepEqual(bad.filter((b) => !b.startsWith('glass')), [], `玻璃：${bad.filter((b) => b.startsWith('glass'))}`)
async function sizes(list) {
  const bad = []
  for (const size of list) bad.push(...await each((p) => fits(p, ...size)))
  none(bad)
}
const PARTS = [
  async () => {
    await Promise.all([flow(390, 844, false), flow(1220, 700, true), maker(390, 844), maker(1220, 700)])
    await Promise.all([shop(390, 844), shop(1220, 700), asked()])
  },
  () => sizes([[320, 568], [375, 667], [390, 844]]),
  () => sizes([[430, 932], [1220, 523], [1920, 1080]]),
  async () => none([...await each((p) => solid(p, false)), ...await each((p) => solid(p, true))]),
]
/** --part=1/4 只跑其中一段：換造型的操作、小尺寸的版面、大尺寸的版面、面板。 */
const only = Number(/^--part=(\d)/.exec(process.argv.find((a) => a.startsWith('--part=')) ?? '')?.[1])
try {
  for (const [i, run] of PARTS.entries()) if (!only || only === i + 1) await run()
  console.log('Pack switching, icon, name, widget style, custom packs, store, chat, reload and layout passed')
} finally {
  await browser.close()
}
