// 加到主畫面：manifest 和圖示瀏覽器讀得懂、每種瀏覽器看到的步驟、直接安裝、已經加好的樣子。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const base = process.argv[2] ?? 'http://localhost:5173/'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
async function open(options = {}, init = () => {}) {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, ...options })).newPage()
  page.setDefaultTimeout(8000)
  page.setDefaultNavigationTimeout(30_000)
  await page.addInitScript(() => { localStorage.setItem('baby:lock.enabled', 'false'); localStorage.setItem('baby:locale', '"zh-CN"') })
  await page.addInitScript(init)
  await page.goto(`${base}#/settings`)
  await page.locator('[data-screen=settings]').waitFor()
  return page
}
const shot = async (page, name) => { if (process.env.SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) } }

async function readable() {
  const page = await open()
  const cdp = await page.context().newCDPSession(page)
  const { errors, data, manifest } = await cdp.send('Page.getAppManifest')
  assert.deepEqual(errors, [])
  const { icons, start_url: start } = JSON.parse(data)
  assert.equal(start, './')
  // id 寫 ./ 會變成網域的根目錄，和同一個網域的其他網站撞在一起；不寫就是用 start_url。
  assert.equal(manifest.id, new URL(base).href)
  for (const { src, sizes } of icons) {
    const size = await page.evaluate(async (url) => { const bmp = await createImageBitmap(await (await fetch(url)).blob()); return `${bmp.width}x${bmp.height}` }, new URL(src, base).href)
    assert.equal(size, sizes)
  }
  assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter((e) => e.errorId !== 'in-incognito'), [])
}
async function iphone() {
  const page = await open({ userAgent: IPHONE })
  await page.locator('[data-act=install]').click()
  await page.locator('[data-way=ios] li').nth(2).waitFor()
  await shot(page, 'install-ios')
  await page.getByText('前往备份').click()
  await page.locator('[data-screen=settings-backup]').waitFor()
}
async function ask() {
  const page = await open({}, () => {
    window.addEventListener('beforeinstallprompt', (e) => { if (e.isTrusted) e.stopImmediatePropagation() }, true)
  })
  await page.locator('[data-act=install]').click()
  await page.locator('[data-way=menu]').waitFor()
  await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { window.asked = true }, userChoice: Promise.resolve({ outcome: 'accepted' }) })))
  await shot(page, 'install-ask')
  await page.locator('[data-act=install-go]').click()
  await page.getByText('已添加到主屏幕').waitFor()
  assert.equal(await page.evaluate(() => window.asked), true)
}
async function installed() {
  const page = await open({}, () => {
    const real = window.matchMedia.bind(window)
    window.matchMedia = (q) => (q.includes('standalone') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : real(q))
  })
  await page.getByText('已安装', { exact: true }).waitFor()
  assert.equal(await page.locator('[data-act=install]').count(), 0)
}

try {
  await Promise.all([readable, iphone, ask, installed].map((step) => step().catch((err) => { console.error(`failed at ${step.name}`); throw err })))
  console.log('install ok')
} finally { await browser.close() }
