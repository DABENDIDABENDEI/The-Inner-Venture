// 畫禮物的插圖。node scripts/art/gifts.mjs 會重新產生 src/core/gifts/art/*.webp（需要 python3 和 Pillow）。
// 加一樣：在 gift-shapes.mjs 補一個圖，再到 src/core/gifts/index.ts 補價格和關鍵字、核心語言檔 common.gifts 補名稱。
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { GIFTS } from './gift-shapes.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const OUT = process.env.OUT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/core/gifts/art')
const SIZE = 256
const only = process.argv.slice(2)
const names = Object.keys(GIFTS).filter((n) => !only.length || only.includes(n))
/** 外面一圈白邊，像剪下來的貼紙，放在深色背景上也看得清楚。 */
const EDGE = '<filter id="edge" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="4.500" result="big"/><feGaussianBlur in="big" stdDeviation=".7" result="soft"/><feFlood flood-color="#fff"/><feComposite in2="soft" operator="in" result="rim"/><feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'

const dir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? os.tmpdir(), 'gifts-'))
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } })
fs.mkdirSync(OUT, { recursive: true })
for (const name of names) {
  await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${SIZE}" height="${SIZE}"><defs>${EDGE}</defs><g filter="url(#edge)">${GIFTS[name]()}</g></svg>`)
  await page.screenshot({ path: path.join(dir, `${name}.png`), omitBackground: true })
}
await browser.close()
execFileSync('python3', ['-I', '-c', `
import sys,os
from PIL import Image
src,out=sys.argv[1:3]; n=0
for f in sorted(os.listdir(src)):
    p=os.path.join(out,f[:-4]+'.webp'); Image.open(os.path.join(src,f)).save(p,quality=86,method=6); n+=os.path.getsize(p)
print(len(os.listdir(src)),'張，共',round(n/1024),'KB')
`, dir, OUT], { stdio: 'inherit' })
fs.rmSync(dir, { recursive: true })
