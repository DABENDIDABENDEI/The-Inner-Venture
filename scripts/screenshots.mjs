// 截圖檢查：對每個畫面拍 390px 寬的亮色和暗色（簡體），另外拍繁體和 1280px 電腦版。
// 用法：先 `npm run dev -- --port 5199`，再 `node scripts/screenshots.mjs [網址前綴] [只拍含這段的名稱]`
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { fakeMusic, listenOnce } from './fake-music.mjs'

// 用環境裡預先裝好的 Playwright（不寫進 package.json）。
const { chromium } = createRequire(import.meta.url)('playwright')

const BASE = process.argv[2] || 'http://localhost:5199/'
const ONLY = process.argv[3] || ''
const OUT = 'screenshots/out'
const SHOTS = JSON.parse(fs.readFileSync('scripts/screens.json', 'utf8'))

async function shoot(browser, { name, hash, width = 390, height = 844, theme, locale, scale = 2, scrollTo }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale })
  await page.addInitScript(([th, lo]) => {
    localStorage.setItem('baby:theme', JSON.stringify(th))
    localStorage.setItem('baby:locale', JSON.stringify(lo))
    localStorage.setItem('baby:lock.enabled', 'false')
  }, [theme, locale])
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  if (name.startsWith('music')) {
    await fakeMusic(page)
    await listenOnce(page, BASE)
  }
  await page.goto(BASE + '#' + hash)
  await page.waitForTimeout(900)
  if (scrollTo !== undefined) {
    await page.evaluate((i) => { const p = document.querySelector('.pager'); p.scrollTo({ left: i * p.clientWidth, behavior: 'instant' }) }, scrollTo)
    await page.waitForTimeout(600)
  }
  const file = `${OUT}/${name}-${theme}-${locale}-${width}.png`
  await page.screenshot({ path: file })
  await page.close()
  return { file, errors }
}

const browser = await chromium.launch()
fs.mkdirSync(OUT, { recursive: true })
for (const s of SHOTS.filter((x) => x.name.includes(ONLY))) {
  const variants = [{ theme: 'light', locale: 'zh-CN' }, { theme: 'dark', locale: 'zh-CN' }]
  if (s.tw) variants.push({ theme: 'dark', locale: 'zh-TW' })
  if (s.desktop) variants.push({ theme: 'dark', locale: 'zh-CN', width: 1280, height: 800, scale: 1 })
  for (const v of variants) {
    const r = await shoot(browser, { ...s, ...v })
    console.log(r.file, r.errors.length ? `ERRORS: ${r.errors.join(' | ')}` : '')
  }
}
await browser.close()
