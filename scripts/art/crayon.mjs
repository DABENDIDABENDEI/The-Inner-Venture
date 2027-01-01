// 油畫棒：在有顏色的紙上用油畫棒塗出一件東西。筆觸粗，會露出底下的紙，亮面多塗一層。
import { dice, line, r, save, smooth, svg } from './lib.mjs'

const C = { coral: '#EF7A5E', butter: '#F6CF5E', sky: '#8CC6E4', leaf: '#86BC74', cream: '#FBF1DC', blush: '#F3ADA0', blue: '#4B79C4', clay: '#B9573C', moss: '#4B7D55', night: '#22304A', brown: '#7A4A35' }
const PAPER = { navy: '#2C3E5E', forest: '#2F5548', brick: '#963F30', ochre: '#D0922F', plum: '#5E3C4A', slate: '#51666F', sand: '#E6D3AE', teal: '#2F6C73' }
let d = dice('crayon')
const GRAIN = '<filter id="k" filterUnits="userSpaceOnUse" x="0" y="0" width="112" height="112"><feTurbulence type="fractalNoise" baseFrequency=".42" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4 3.7" result="m"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" result="w"/><feComposite in="w" in2="m" operator="in"/></filter>'
/** 沿著一個方向一來一回塗滿一塊。 */
function rub(pts, color, { turn = -38, gap = 4.4, width = 6.8, o = 1 } = {}) {
  const a = (turn * Math.PI) / 180
  const spin = ([x, y], k) => [x * Math.cos(k) - y * Math.sin(k), x * Math.sin(k) + y * Math.cos(k)]
  const poly = pts.map((p) => spin(p, -a))
  const ys = poly.map((p) => p[1])
  let path = ''
  let k = 0
  for (let y = Math.min(...ys) + width * 0.4; y < Math.max(...ys) - width * 0.2; y += gap) {
    const hits = poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length]; return (p[1] <= y) === (q[1] <= y) ? [] : [p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])] }).sort((m, n) => m - n)
    for (let i = 0; i + 1 < hits.length; i += 2) {
      const pad = Math.min(width * 0.42, (hits[i + 1] - hits[i]) / 2)
      const ends = [[hits[i] + pad + d.by(0.9), y + d.by(0.7)], [hits[i + 1] - pad + d.by(0.9), y + d.by(0.7)]].map((e) => spin(e, a))
      if (k++ % 2) ends.reverse()
      path += `M${r(ends[0][0])} ${r(ends[0][1])}L${r(ends[1][0])} ${r(ends[1][1])}`
    }
  }
  // 底下先薄薄塗一層，縫裡才不會太黑。
  const under = width > 5.5 ? `<path d="${line(pts, true)}" fill="${C[color]}" fill-opacity=".72"/>` : ''
  return `${under}<path d="${path}" stroke="${C[color]}" stroke-width="${width}"${o < 1 ? ` stroke-opacity="${o}"` : ''}/>`
}
/** 一筆粗線。 */
const mark = (pts, color, width = 4.6, curve = true) => `<path d="${line((curve ? smooth(pts, false, 4) : pts).map(([x, y]) => [x + d.by(0.5), y + d.by(0.5)]))}" stroke="${C[color]}" stroke-width="${width}"/>`
const blob = (pts) => smooth(pts, true, 5)
const oval = (x, y, a, b = a, n = 18) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [x + a * Math.cos(t), y + b * Math.sin(t)] })
const box = (x, y, w, h, tilt = 0) => [[x, y + tilt], [x + w, y], [x + w + tilt * 0.4, y + h], [x, y + h]]
const star = (x, y, s, n = 5, k = 0.44) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; const l = i % 2 ? s * k : s; return [x + l * Math.cos(a), y + l * Math.sin(a)] })
const heart = (x, y, s) => blob([[x, y + 8 * s], [x - 8 * s, y], [x - 7 * s, y - 6 * s], [x - 3 * s, y - 6.5 * s], [x, y - 3 * s], [x + 3 * s, y - 6.5 * s], [x + 7 * s, y - 6 * s], [x + 8 * s, y]])
/** 先塗底色，再換方向蓋一層亮的。 */
const solid = (pts, base, light, more = {}) => [rub(pts, base, more), light ? rub(pts, light, { ...more, turn: (more.turn ?? -38) + 64, gap: 11, width: 3.6, o: 0.75 }) : '']
const dots = (pts, color, w = 7) => pts.map(([x, y]) => `<path d="M${x} ${y}h.1" stroke="${C[color]}" stroke-width="${w}"/>`).join('')

const icons = {
  chat: ['teal', () => [solid(blob([[14, 32], [26, 18], [54, 16], [72, 30], [66, 48], [44, 54], [28, 66], [30, 53], [17, 46]]), 'butter', 'cream'), solid(blob([[48, 62], [62, 52], [80, 54], [88, 66], [82, 78], [84, 90], [70, 82], [52, 80]]), 'coral', 'blush'), dots([[31, 35], [43, 34], [55, 33]], 'night', 6)]],
  sms: ['navy', () => [solid(box(14, 28, 72, 48, 2), 'cream'), mark([[16, 31], [50, 58], [84, 29]], 'coral', 6, false), mark([[16, 74], [38, 52]], 'blush', 4, false), mark([[84, 74], [62, 52]], 'blush', 4, false), rub(heart(70, 30, 1.25), 'coral')]],
  character: ['brick', () => [solid(box(22, 16, 42, 62, 4), 'sky'), solid(box(36, 24, 44, 64, -2), 'cream'), solid(star(58, 52, 18), 'butter', 'coral', { width: 5, gap: 4 }), mark([[44, 78], [72, 77]], 'blue', 4)]],
  persona: ['ochre', () => [mark([[38, 8], [48, 30], [62, 8]], 'night', 5.4, false), solid(box(22, 30, 56, 56), 'cream'), rub(oval(50, 50, 10), 'blue'), rub(blob([[34, 78], [37, 66], [50, 62], [63, 66], [66, 78]]), 'blue'), mark([[42, 35], [58, 35]], 'coral', 5, false)]],
  worldbook: ['forest', () => [solid(blob([[12, 34], [30, 28], [49, 37], [49, 82], [30, 74], [12, 79]]), 'cream', null, { turn: 8 }), solid(blob([[51, 37], [70, 28], [88, 34], [88, 79], [70, 74], [51, 82]]), 'butter', 'cream', { turn: -8 }), mark([[50, 36], [50, 84]], 'coral', 5), ...[46, 56, 66].map((y) => mark([[20, y], [32, y - 2], [42, y + 2]], 'blue', 3)), rub(star(69, 52, 10), 'coral', { width: 4.4, gap: 3.4 })]],
  prompts: ['plum', () => [solid(blob([[50, 14], [72, 24], [76, 44], [62, 60], [60, 70], [40, 70], [38, 60], [24, 44], [28, 24]]), 'butter', 'cream'), mark([[38, 76], [62, 75]], 'sky', 5.4), mark([[41, 84], [59, 83]], 'sky', 5.4), mark([[43, 66], [40, 46], [50, 54], [60, 46], [57, 66]], 'coral', 3.6, false), mark([[12, 30], [6, 27]], 'butter', 4), mark([[88, 30], [94, 27]], 'butter', 4)]],
  space: ['navy', () => [solid(oval(50, 50, 24), 'coral', 'butter'), mark([[10, 66], [30, 66], [62, 50], [90, 28]], 'cream', 6), mark([[30, 40], [50, 34], [66, 38]], 'blush', 4), rub(star(80, 74, 9, 4, 0.34), 'butter', { width: 3.6, gap: 3 }), dots([[20, 22], [78, 14], [22, 84]], 'sky', 5)]],
  letters: ['sand', () => [solid(box(28, 12, 44, 44, 2), 'cream', 'sky'), mark([[36, 26], [62, 25]], 'night', 3), mark([[36, 36], [56, 35]], 'night', 3), solid([[14, 42], [50, 66], [86, 42], [86, 86], [14, 86]], 'clay', 'coral'), rub(oval(50, 68, 9), 'butter', { width: 5, gap: 4 })]],
  wallet: ['slate', () => [solid(oval(62, 30, 16), 'butter', 'cream'), solid(blob([[14, 42], [50, 38], [84, 42], [86, 62], [83, 84], [50, 87], [16, 84], [13, 62]]), 'clay', 'coral', { turn: 4 }), mark([[18, 50], [50, 47], [82, 50]], 'night', 3.4), solid(blob([[62, 56], [88, 55], [88, 71], [62, 71]]), 'butter', null, { width: 5, gap: 4 }), dots([[71, 63.500]], 'night', 6)]],
  diary: ['ochre', () => [solid(box(24, 14, 54, 74, 2), 'blue', 'sky', { turn: 80 }), mark([[30, 15], [30, 87]], 'night', 7, false), solid(box(42, 28, 26, 20), 'cream', null, { width: 5, gap: 4 }), mark([[80, 20], [80, 88]], 'cream', 3.4, false), mark([[64, 76], [64, 95]], 'coral', 6, false)]],
  notes: ['teal', () => [solid(box(18, 14, 52, 72, 3), 'cream', null, { turn: 10 }), ...[32, 44, 56].map((y, i) => mark([[27, y], [[58, 54, 44][i], y - 1]], 'blue', 3.4, false)), mark([[88, 26], [56, 66]], 'coral', 11, false), mark([[56, 66], [49, 76]], 'night', 6, false), mark([[90, 22], [86, 28]], 'blush', 11, false)]],
  games: ['forest', () => [solid(blob([[22, 34], [50, 36], [78, 34], [92, 58], [88, 78], [74, 78], [62, 64], [38, 64], [26, 78], [12, 78], [8, 58]]), 'sky', 'cream'), mark([[28, 42], [28, 58]], 'night', 5, false), mark([[20, 50], [36, 50]], 'night', 5, false), dots([[66, 54], [76, 44]], 'coral', 9), dots([[76, 54], [66, 44]], 'butter', 7), mark([[50, 34], [50, 22], [62, 14]], 'cream', 4)]],
  music: ['brick', () => [solid(oval(50, 52, 36), 'night', 'blue', { turn: 20 }), rub(oval(50, 52, 15), 'butter', { width: 5, gap: 4 }), dots([[50, 52]], 'night', 6), mark([[24, 40], [32, 28], [44, 22]], 'sky', 3.4), mark([[76, 64], [68, 76], [56, 82]], 'sky', 3.4)]],
  weather: ['slate', () => [solid(oval(64, 34, 18), 'butter', 'coral'), ...[[64, 8], [88, 18], [94, 40], [40, 16]].map(([x, y]) => mark([[x, y], [x + (64 - x) * 0.2, y + (34 - y) * 0.2]], 'butter', 4, false)), solid(blob([[14, 66], [18, 52], [32, 46], [46, 40], [60, 48], [76, 54], [80, 68], [66, 74], [28, 75]]), 'cream', 'sky', { turn: 5 }), ...[30, 48, 66].map((x) => mark([[x, 80], [x - 4, 91]], 'sky', 4.6, false))]],
  calendar: ['plum', () => [solid(box(18, 22, 64, 62, 2), 'cream', null, { turn: 6 }), solid(box(18, 20, 64, 17, 1), 'coral', 'blush', { turn: 4 }), mark([[34, 12], [34, 27]], 'butter', 5.4, false), mark([[66, 12], [66, 27]], 'butter', 5.4, false), dots([[32, 50], [50, 50], [68, 50], [32, 66]], 'sky', 7), rub(heart(58, 68, 1.35), 'coral', { width: 5, gap: 4 })]],
  pomodoro: ['forest', () => [solid(blob([[50, 32], [70, 27], [88, 42], [88, 64], [72, 84], [50, 88], [28, 84], [12, 64], [12, 42], [30, 27]]), 'coral', 'butter'), mark([[50, 34], [34, 22]], 'leaf', 6), mark([[50, 34], [66, 21]], 'leaf', 6), mark([[50, 34], [50, 12]], 'leaf', 6), mark([[50, 60], [50, 44]], 'cream', 5, false), mark([[50, 60], [63, 67]], 'cream', 5, false)]],
  'photo-wall': ['navy', () => [solid(box(14, 30, 72, 54, 1), 'butter', 'cream', { turn: 6 }), solid(box(36, 18, 28, 14), 'butter', null, { turn: 6, width: 5, gap: 4 }), rub(oval(50, 58, 20), 'night'), rub(oval(50, 58, 12), 'sky', { width: 5, gap: 4 }), mark([[43, 53], [50, 49]], 'cream', 4), dots([[76, 40]], 'coral', 8)]],
  'his-phone': ['sand', () => [solid(box(30, 10, 42, 80, 1), 'night', 'blue', { turn: 84 }), solid(box(36, 20, 30, 54), 'sky', 'cream', { width: 5, gap: 4 }), rub(heart(51, 47, 1.35), 'coral', { width: 4.6, gap: 3.6 }), dots([[51, 83]], 'cream', 5)]],
  store: ['teal', () => [mark([[34, 40], [36, 20], [50, 12], [64, 20], [66, 40]], 'cream', 5.4), solid([[20, 36], [80, 36], [86, 88], [14, 88]], 'coral', 'blush'), mark([[20, 48], [80, 48]], 'butter', 6, false), rub(oval(50, 68, 9), 'cream', { width: 5, gap: 4 })]],
  settings: ['ochre', () => [...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return mark([[50 + 24 * Math.cos(a), 50 + 24 * Math.sin(a)], [50 + 37 * Math.cos(a), 50 + 37 * Math.sin(a)]], 'night', 11, false) }), solid(oval(50, 50, 27), 'night', 'blue'), rub(oval(50, 50, 11), 'cream', { width: 5, gap: 4 })]],
  beautify: ['slate', () => [solid(blob([[46, 20], [70, 22], [88, 40], [84, 58], [66, 62], [60, 74], [46, 86], [24, 80], [12, 60], [18, 36]]), 'cream', 'butter', { turn: 12 }), dots([[34, 42]], 'coral', 13), dots([[54, 34]], 'blue', 12), dots([[72, 44]], 'leaf', 12), dots([[30, 62]], 'butter', 12), mark([[94, 64], [68, 88]], 'clay', 6, false), mark([[68, 88], [60, 94]], 'coral', 9, false)]],
  help: ['brick', () => [mark([[32, 36], [36, 20], [52, 14], [68, 22], [68, 38], [54, 48], [50, 64]], 'butter', 13), mark([[34, 32], [40, 20], [54, 17]], 'cream', 4), dots([[50, 83]], 'butter', 15)]],
  pear: ['navy', () => [solid(blob([[50, 22], [62, 34], [66, 50], [78, 66], [72, 86], [50, 91], [28, 86], [22, 66], [34, 50], [38, 34]]), 'leaf', 'butter'), mark([[50, 24], [54, 10]], 'brown', 5), rub(blob([[56, 16], [72, 8], [82, 14], [68, 22]]), 'moss', { width: 4.6, gap: 3.6 })]],
  tulip: ['ochre', () => [mark([[50, 52], [50, 94]], 'moss', 6), rub(blob([[50, 88], [30, 78], [24, 58], [42, 70]]), 'moss', { width: 5, gap: 4 }), solid(blob([[30, 16], [40, 28], [50, 12], [60, 28], [70, 16], [74, 40], [62, 56], [38, 56], [26, 40]]), 'coral', 'blush')]],
  house: ['teal', () => [solid(box(24, 46, 52, 42), 'cream', null, { turn: 4 }), solid([[14, 50], [50, 16], [86, 50]], 'coral', 'blush'), rub(box(42, 62, 16, 26), 'blue', { width: 5, gap: 4 }), mark([[10, 90], [90, 90]], 'leaf', 6, false)]],
}
save('crayon', Object.fromEntries(Object.entries(icons).map(([name, [paper, build]]) => {
  d = dice(name)
  const edge = `M${r(14 + d.by(1))} 5L${r(86 + d.by(1))} 4Q96 5 95 15L96 ${r(85 + d.by(1))}Q95 96 85 95L15 96Q4 95 5 85L4 15Q5 5 14 5Z`
  return [name, svg(`${GRAIN}<path d="${edge}" fill="${PAPER[paper]}"/><g filter="url(#k)" fill="none" stroke-linecap="round" stroke-linejoin="round">${build().flat(9).join('')}</g>`)]
})))
const loose = (parts, w, h) => svg(`${GRAIN}<g filter="url(#k)" fill="none" stroke-linecap="round" stroke-linejoin="round">${parts.flat(9).join('')}</g>`, w, h)
d = dice('decor')
const daisy = (x, y, s, c, core = 'butter') => [...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return mark([[x + s * 0.35 * Math.cos(a), y + s * 0.35 * Math.sin(a)], [x + s * Math.cos(a), y + s * Math.sin(a)]], c, s * 0.72, false) }), dots([[x, y]], core, s * 0.8)]
save('crayon-decor', {
  // 時鐘旁邊的：藍色花瓶裡三枝花，旁邊一顆梨。
  mascot: loose([mark([[46, 62], [30, 30]], 'moss', 4.6), mark([[50, 62], [54, 22]], 'moss', 4.6), mark([[54, 62], [76, 36]], 'moss', 4.6), ...daisy(28, 24, 14, 'coral'), ...daisy(55, 20, 12.5, 'butter', 'clay'), ...daisy(80, 32, 13, 'sky'), solid(blob([[38, 58], [62, 58], [68, 78], [62, 98], [38, 98], [32, 78]]), 'blue', 'sky'), solid(blob([[88, 72], [94, 80], [102, 90], [97, 100], [88, 102], [79, 100], [74, 90], [82, 80]]), 'leaf', 'butter', { width: 5.6, gap: 4 }), mark([[88, 74], [91, 65]], 'brown', 3.6), mark([[10, 102], [104, 103]], 'ochre' in C ? 'ochre' : 'clay', 4, false)], 112, 108),
  sun: loose([solid(oval(40, 40, 20), 'butter', 'coral'), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return mark([[40 + 27 * Math.cos(a), 40 + 27 * Math.sin(a)], [40 + 35 * Math.cos(a), 40 + 35 * Math.sin(a)]], 'butter', 5, false) })], 80, 80),
  hearts: loose([rub(heart(26, 32, 2.2), 'coral'), rub(heart(60, 20, 1.5), 'blush')], 80, 54),
  flowers: loose([mark([[16, 66], [16, 32]], 'moss', 4), mark([[40, 66], [40, 26]], 'moss', 4), mark([[64, 66], [64, 36]], 'moss', 4), ...daisy(16, 26, 9.5, 'coral'), ...daisy(40, 18, 9.5, 'butter', 'clay'), ...daisy(64, 31, 9.5, 'sky')], 80, 70),
  // 擺在卡片上緣的：一顆梨、一顆檸檬。
  peek: loose([solid(blob([[22, 6], [29, 14], [36, 26], [31, 35], [22, 37], [12, 35], [8, 26], [15, 14]]), 'leaf', 'butter', { width: 5.6, gap: 4 }), mark([[22, 8], [25, 2]], 'brown', 3, false), solid(blob([[46, 26], [56, 15], [70, 14], [82, 24], [72, 35], [56, 36]]), 'butter', 'cream', { width: 5.6, gap: 4 })], 90, 40),
})
