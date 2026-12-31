// 畫設定頁的插圖：最上面那張卡（moon.svg，貼圖兔子抱著星星睡在布月亮上）和兩個捷徑的圖示（prompts.svg、worldbook.svg）。
// node scripts/art/settings.mjs 會重新產生 src/shell/components/settings/art/ 裡的 SVG。
// moon.svg 的底是透明的，天空的顏色在 src/shell/components/settings/tokens.css（--banner-sky）。圖貼在卡片右下角，上面多留 120 的天空和吊線，卡片變高也接得到頂。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { svg } from './lib.mjs'
import { bunnyHead } from './sticker-poses.mjs'

const [INK, FUR, MOON, STAR, CLOUD, SHADE, BLANKET, NAVY, COVER] = ['#5A4650', '#FFFDFB', '#FFE3A0', '#FFCB4D', '#F4FAFF', '#CFE3F2', '#6CC9B3', '#3F78AC', '#EE5A6B']
const st = (w = 4.2) => `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`
const shape = (d, fill, w) => `<path d="${d}" fill="${fill}" ${st(w)}/>`
/** 縫線。 */
const seam = (d, color, w = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="6 5" stroke-linecap="round"/>`
const at = (x, y, body, turn = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${body}</g>`
/** 圓角的星星：先畫粗邊再填色。 */
const starD = (r) => `M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const k = i % 2 ? r * 0.56 : r; return `${(k * Math.cos(a)).toFixed(1)} ${(k * Math.sin(a)).toFixed(1)}` }).join('L')}Z`
const star = (x, y, r, turn = 0) => at(x, y, `<path d="${starD(r)}" fill="${STAR}" stroke="${INK}" stroke-width="${r * 0.42 + 6}" stroke-linejoin="round"/><path d="${starD(r)}" fill="${STAR}" stroke="${STAR}" stroke-width="${r * 0.42}" stroke-linejoin="round"/>`, turn)
/** 用線掛著的小星星。 */
const hung = (x, y, r, turn) => `<path d="M${x} -120V${y - r}" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.800" stroke-dasharray="5 4"/>${star(x, y, r, turn)}`
const arm = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${FUR}" stroke-width="12" stroke-linecap="round"/>`
const puffs = (list, fill) => `<g fill="${INK}">${list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 4.2}"/>`).join('')}</g><g fill="${fill}">${list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`

const moon = shape('M150 20A86 86 0 1 0 196 168A70 70 0 1 1 150 20Z', MOON, 4.6) + seam('M118 32A76 76 0 0 0 105 174', '#FFFFFF', 2.4) + '<g fill="#F6C76B" opacity=".7"><circle cx="84" cy="92" r="7"/><circle cx="80" cy="120" r="4.500"/><circle cx="96" cy="70" r="4"/></g>'
const back = puffs([[92, 214, 30], [140, 200, 32], [196, 196, 36], [248, 206, 36], [286, 200, 30]], SHADE)
/** 由後到前：尾巴、身體、被子、星星、手、頭。頭蓋住手的根部。 */
const bunny = `<circle cx="262" cy="150" r="14" fill="${FUR}" ${st()}/>`
  + shape('M150 182Q150 104 206 104Q258 106 258 160Q258 184 236 184Z', FUR)
  + shape('M190 108Q236 88 256 126Q270 158 262 188H186Q206 146 190 108Z', BLANKET) + seam('M200 112Q236 98 250 130Q261 156 255 180', '#FFFFFF') + seam('M199 112Q212 146 196 180', '#FFFFFF')
  + at(231, 152, `<path d="M0 11C-16 0 -12 -12 -5.500 -11Q-1 -10 0 -5Q1 -10 5.500 -11C12 -12 16 0 0 11Z" fill="#FFF3DC" ${st(3.4)}/>`, -8)
  + star(130, 182, 27, -8) + arm('M172 160Q176 184 148 186') + arm('M112 156Q98 180 116 188')
  + bunnyHead({ x: 146, y: 126, turn: -9, eyes: 'sleep', mouth: 'cat', ear: 3, s: 0.84, red: 0.85 })
const front = puffs([[60, 240, 24], [102, 236, 25], [150, 240, 27], [202, 232, 30], [252, 236, 30], [292, 230, 28]], CLOUD)
const dots = [[24, 40], [60, 8], [120, -30], [204, 14], [286, 24], [276, 118], [150, -70], [40, -60], [250, -40]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1.6 : 2.2}" fill="${i % 2 ? '#FFFFFF' : '#FFE9B0'}" opacity=".8"/>`).join('')
const z = (x, y, s) => at(x, y, `<path d="M-6 -6H6L-6 6H6" fill="none" stroke="#FFFFFF" stroke-width="${4.4}" stroke-linecap="round" stroke-linejoin="round"/>`, 8, s)

/** 外面一圈白邊，像剪下來的貼紙：同一張圖把線加粗、全部塗白，墊在下面。深色背景上才看得清楚。 */
const cut = (body) => `<g>${body.replace(/<path[^>]*stroke-dasharray[^>]*\/>/g, '').replace(/(fill|stroke)="#[0-9A-Fa-f]+"/g, '$1="#FFFFFF"').replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${Number(w) + 8}"`)}</g>${body}`

/** 羽毛筆和墨水瓶。 */
const quill = shape('M43 40C35 33 37 25 43 21L45 26C46 15 56 9 63 8L62 13C70 5 81 3 91 5C93 14 91 22 87 28L80 27L83 33C80 38 75 41 70 43L65 39L66 45C58 48 50 46 43 40Z', '#A9D8F2', 4.6)
  + shape('M35 53Q50 34 76 17', 'none', 4.6)
  + shape('M18 72Q18 60 30 59H52Q64 60 64 72V82Q64 94 52 94H30Q18 94 18 82Z', NAVY, 4.6) + shape('M29 50H53Q56 50 56 54.500Q56 59 53 59H29Q26 59 26 54.500Q26 50 29 50Z', '#FFF3DC', 4.6)
  + seam('M25 72Q25 66 32 66H50Q57 66 57 72', '#FFFFFF', 2.4) + star(41, 80, 6.5, -8)
/** 攤開的書。 */
const book = shape('M7 34Q7 27 14 27H86Q93 27 93 34V78Q93 85 86 85H60Q56 90 50 90Q44 90 40 85H14Q7 85 7 78Z', COVER, 4.6)
  + shape('M68 74V95L74.500 89.500L81 95V72Z', BLANKET, 4.2)
  + seam('M15 80H40M60 80H63M86 80H87', '#FFFFFF', 2.4)
  + shape('M50 28Q36 15 15 19V71Q36 67 50 80Z', '#FFF8EA', 4.6) + shape('M50 28Q64 15 85 19V71Q64 67 50 80Z', '#FFF8EA', 4.6)
  + seam('M23 33Q34 33 42 39M23 45Q34 45 42 51M23 57Q34 57 42 63', '#C9A98A', 2.8) + star(68, 43, 9, 8)

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/shell/components/settings/art')
const ARTS = {
  moon: svg(`<g transform="translate(0 120)">${dots}${moon}${hung(176, 62, 10, 10)}${hung(222, 40, 8, -12)}${hung(262, 76, 11, 8)}${back}${bunny}${z(214, 88, 1)}${z(232, 70, 0.75)}${front}${seam('M84 226Q98 216 116 221M134 223Q150 215 168 222M184 212Q204 204 224 214M238 218Q254 211 272 217', '#8FB4D2', 2)}</g>`, 300, 360),
  prompts: svg(at(3, 3, cut(quill), 0, 0.94)),
  worldbook: svg(at(3, 1, cut(book), 0, 0.94)),
}
for (const [name, text] of Object.entries(ARTS)) {
  fs.writeFileSync(path.join(DIR, `${name}.svg`), text)
  console.log(`${name}.svg`, (text.length / 1024).toFixed(1), 'KB')
}
