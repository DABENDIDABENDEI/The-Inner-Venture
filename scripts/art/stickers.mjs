// 畫內建的表情包：垂耳的小白兔，左耳旁邊夾著一顆星星。每張是一小段循環動畫。
// node scripts/art/stickers.mjs 會重新產生 src/features/chat/stickers/*.webp（需要 python3 和 Pillow 把影格合成動畫）。
// 加一張：在 POSES 補一筆，再到聊天語言檔的 sticker.art 補上名稱。
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { POSES } from './sticker-poses.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUT = process.env.OUT ?? path.resolve(HERE, '../../src/features/chat/stickers')
const [SIZE, FRAMES, STEP] = [240, 12, 90]
const only = process.argv.slice(2)

const frameDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'stickers-'))
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: SIZE * FRAMES, height: SIZE } })
fs.mkdirSync(OUT, { recursive: true })
// 一張的每一格排成一排，一次截下來再切開。
for (const [name, draw] of Object.entries(POSES)) {
  if (only.length && !only.includes(name)) continue
  const row = Array.from({ length: FRAMES }, (_, i) => draw(i / FRAMES).replace('id="cut"', `id="cut${i}"`).replace('url(#cut)', `url(#cut${i})`))
  await page.setContent(`<style>body{margin:0;display:flex;background:transparent}svg{flex:none}</style>${row.join('')}`)
  await page.screenshot({ path: path.join(frameDir, `${name}.png`), omitBackground: true })
}
await browser.close()
execFileSync('python3', ['-I', '-c', `
import sys,glob,os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
src,out,step=sys.argv[1],sys.argv[2],int(sys.argv[3])
def one(n):
    row=Image.open(f'{src}/{n}.png').convert('RGBA')
    h=row.height
    fs=[row.crop((x,0,x+h,h)) for x in range(0,row.width,h)]
    p=f'{out}/{n}.webp'
    fs[0].save(p,save_all=True,append_images=fs[1:],duration=step,loop=0,quality=72,method=4)
    return os.path.getsize(p)
names=sorted(os.path.basename(f)[:-4] for f in glob.glob(src+'/*.png'))
with ProcessPoolExecutor() as pool: sizes=list(pool.map(one,names))
print(len(names),'張，最大',round(max(sizes)/1024),'KB，共',round(sum(sizes)/1024),'KB')
`, frameDir, OUT, String(STEP)], { stdio: 'inherit' })
fs.rmSync(frameDir, { recursive: true })
