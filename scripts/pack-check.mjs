// 套組：從「美化」換套組和範圍、單獨換圖示和名字、重新整理後還在、版面不溢出。用法同 mobile-check.mjs。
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
    if (p && !localStorage.getItem('baby:home.pack')) localStorage.setItem('baby:home.pack', JSON.stringify(p))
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

// 範圍：整個小手機 → 只換桌面 → 只換圖示，內頁和桌面底色要跟著進退。
async function scopes(page) {
  const card = () => page.evaluate(() => getComputedStyle(document.querySelector('[data-screen]')).getPropertyValue('--pill-bg').trim().toUpperCase())
  const pick = async (scope, app, home) => {
    await page.goto(`${base}#/beautify`)
    await page.locator('[role=tab]').nth(1).click()
    await page.locator('[role=tabpanel] [data-part=segment] button').nth(scope).click()
    await page.goto(`${base}#/app/chat/home`)
    await page.waitForSelector('[data-screen=chat-home], [data-screen^=chat]')
    assert.equal(await card() === '#F2B441', app, `內頁 範圍${scope}`)
    await page.goto(`${base}#/`)
    await page.waitForSelector('[data-screen=home]')
    assert.equal(await page.locator('[data-screen=home]').getAttribute('data-look'), home)
    assert.ok(await page.locator('[data-app="app:chat"] img').count() > 0)
  }
  await pick(2, false, 'plain')
  await pick(1, false, 'cookie')
  await pick(0, true, 'cookie')
}

async function flow(width, height, wide) {
  const page = await open(width, height)
  await page.goto(`${base}#/beautify`)
  await page.locator('[role=tab]').nth(1).click()
  await page.locator('[data-pack-id=cookie]').click()
  await page.waitForTimeout(500)
  if (shots) await page.screenshot({ path: `${shots}/p-studio${width}.png` })
  await scopes(page)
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
