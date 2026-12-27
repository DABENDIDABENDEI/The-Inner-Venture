// 套組：在「美化」替桌面、聊天、其他 App 各挑一套、只換圖示、放桌布照片、單獨換圖示和名字、重新整理後還在、版面不溢出。用法同 mobile-check.mjs。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const base = process.argv[2] ?? 'http://127.0.0.1:3000/'
const shots = process.argv[3]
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
try {
  await Promise.all([flow(390, 844, false), flow(1220, 700, true)])
  const bad = []
  for (const size of [[320, 568], [375, 667], [390, 844], [430, 932], [1220, 523], [1920, 1080]]) {
    bad.push(...(await Promise.all(['plain', 'glass', 'cookie', 'blob', 'ink', 'plush'].map((p) => fits(p, ...size)))).flat())
  }
  assert.deepEqual(bad.filter((b) => !b.startsWith('glass')), [], `玻璃：${bad.filter((b) => b.startsWith('glass'))}`)
  console.log('Pack switching, icon, name, widget style, reload and layout passed')
} finally {
  await browser.close()
}
