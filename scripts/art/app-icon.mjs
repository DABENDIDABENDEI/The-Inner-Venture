// 加到主畫面的圖示：表情包那隻垂耳兔從手機裡探出頭。node scripts/art/app-icon.mjs 會重新產生 public/icons/（需要 python3 和 Pillow）。
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { bunnyHead } from './sticker-poses.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/icons')

/** scale：兔子多大。maskable 會被系統裁成圓形或圓角，要留邊。round：自己的圓角（瀏覽器分頁用）。 */
const art = (scale, round = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%">
<defs><linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE3EC"/><stop offset=".55" stop-color="#FFC4D6"/><stop offset="1" stop-color="#C9C4FF"/></linearGradient><clipPath id="c"><rect width="200" height="200" rx="${round}"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="200" height="200" fill="url(#sky)"/>
<g fill="#fff" opacity=".85"><circle cx="34" cy="52" r="3.500"/><circle cx="168" cy="36" r="4.500"/><circle cx="24" cy="140" r="3"/><circle cx="178" cy="132" r="3.500"/></g>
<g transform="translate(100 104) scale(${scale}) translate(-100 -84)">${bunnyHead({ eyes: 'dot', mouth: 'cat', ear: 5, red: 0.9 })}</g></g></svg>`

const FILES = [['icon-192.png', 192, 1.14], ['icon-512.png', 512, 1.14], ['maskable-512.png', 512, 1.02], ['apple-180.png', 180, 1.12], ['tab-64.png', 64, 1.36, 44]]
const browser = await chromium.launch()
fs.mkdirSync(OUT, { recursive: true })
for (const [name, size, scale, round] of FILES) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>body{margin:0;background:transparent}svg{display:block}</style>${art(scale, round)}`)
  await page.screenshot({ path: path.join(OUT, name), omitBackground: !!round })
  await page.close()
}
await browser.close()
// 減到 256 色，檔案小很多。
execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
for p in sys.argv[1:]:
    Image.open(p).convert('RGB').quantize(256, method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.FLOYDSTEINBERG).save(p, optimize=True)
`, ...FILES.filter(([, , , round]) => !round).map(([name]) => path.join(OUT, name))])
