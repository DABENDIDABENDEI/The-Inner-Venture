// 蠟筆小人：像小朋友用蠟筆畫的。塗色是一來一回的筆畫，線條描兩次，都有一點歪。每張都有一個小人。
import { dice, line, r, save, smooth, svg } from './lib.mjs'

export const C = { red: '#E8573F', orange: '#F49B3C', yellow: '#F8CB3F', green: '#5FB05A', sky: '#58ABE0', blue: '#3D67C6', purple: '#9B6CCB', pink: '#F48BAA', brown: '#9A633E', ink: '#3E3A40', skin: '#FFE1C6', white: '#FFFFFF' }
let d = dice('crayon')
const GRAIN = '<filter id="k" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3 2.350" result="m"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.600" result="w"/><feComposite in="w" in2="m" operator="in"/></filter>'
const page = (parts, w = 100, h = 100) => svg(`${GRAIN}<g filter="url(#k)" fill="none" stroke-linecap="round" stroke-linejoin="round">${parts.flat(9).join('')}</g>`, w, h)

/** 沿著一個方向一來一回塗滿一塊。 */
function scribble(pts, color, { turn = -38, gap = 3.4, width = 4, o = 1 } = {}) {
  const a = (turn * Math.PI) / 180
  const spin = ([x, y], k) => [x * Math.cos(k) - y * Math.sin(k), x * Math.sin(k) + y * Math.cos(k)]
  const poly = pts.map((p) => spin(p, -a))
  const ys = poly.map((p) => p[1])
  const rows = []
  for (let y = Math.min(...ys) + gap * 0.5; y < Math.max(...ys); y += gap) {
    const hits = poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length]; return (p[1] <= y) === (q[1] <= y) ? [] : [p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])] }).sort((m, n) => m - n)
    for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i + 1] - hits[i] > 1) rows.push([hits[i], hits[i + 1], y, i])
  }
  let path = ''
  let last
  rows.forEach(([from, to, y, lane], i) => {
    const pad = width * 0.32
    const ends = [[from + pad + d.by(0.7), y + d.by(0.5)], [to - pad + d.by(0.7), y + d.by(0.5)]]
    if (i % 2) ends.reverse()
    const [p, q] = ends.map((e) => spin(e, a))
    const near = last && last.lane === lane && Math.hypot(last.at[0] - p[0], last.at[1] - p[1]) < gap * 3.2
    path += `${near ? 'L' : 'M'}${r(p[0])} ${r(p[1])}L${r(q[0])} ${r(q[1])}`
    last = { at: q, lane }
  })
  return `<path d="${path}" stroke="${color}" stroke-width="${width}"${o < 1 ? ` stroke-opacity="${o}"` : ''}/>`
}
const wobble = (pts, n) => pts.map(([x, y]) => [x + d.by(n), y + d.by(n)])
/** 描邊：兩次，第二次沒對準。 */
const trace = (pts, color, { closed = true, width = 2.2, twice = true } = {}) => `<path d="${line(wobble(pts, 0.35), closed)}${twice ? line(wobble(pts, 0.75), closed) : ''}" stroke="${color}" stroke-width="${width}"/>`
const blob = (pts) => smooth(pts, true, 5)
const oval = (x, y, a, b = a, n = 14) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + 0.3; return [x + a * Math.cos(t), y + b * Math.sin(t)] })
const box = (x, y, w, h, tilt = 0) => [[x, y], [x + w, y + tilt], [x + w - tilt * 0.5, y + h + tilt], [x + tilt * 0.4, y + h]]
/** 塗滿再描邊。 */
const shape = (pts, fill, edge = fill, more = {}) => [scribble(pts, fill, more), edge ? trace(pts, edge, more) : '']
const stroke = (pts, color, width = 3, curve = true) => trace(curve ? smooth(pts, false, 4) : pts, color, { closed: false, width, twice: false })
const heart = (x, y, s) => blob([[x, y + 7 * s], [x - 7 * s, y], [x - 6.5 * s, y - 5.5 * s], [x - 2.5 * s, y - 6 * s], [x, y - 2.5 * s], [x + 2.5 * s, y - 6 * s], [x + 6.5 * s, y - 5.5 * s], [x + 7 * s, y]])
const star = (x, y, s, turn = 0) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + turn; const l = i % 2 ? s * 0.46 : s; return [x + l * Math.cos(a), y + l * Math.sin(a)] })

/** 頭：臉、頭髮、兩點眼睛、笑、紅臉頰。 */
function head(x, y, s, hair = 'short', color = C.brown) {
  const at = (list) => list.map(([a, b]) => [x + a * s, y + b * s])
  const back = { long: at([[-14, -6], [-9, -16], [9, -16], [14, -6], [17, 14], [8, 16], [-8, 16], [-17, 14]]), buns: null, short: null, cap: null, curly: null }[hair]
  const top = {
    short: at([[-14, 1], [-15, -9], [-6, -17], [7, -17], [15, -9], [14, 1], [9, -6], [1, -8], [-7, -5]]),
    long: at([[-14, 3], [-14, -10], [0, -17], [14, -10], [14, 3], [8, -5], [0, -9], [-8, -5]]),
    buns: at([[-14, 1], [-14, -10], [0, -16], [14, -10], [14, 1], [6, -7], [0, -9], [-6, -7]]),
    cap: at([[-15, -4], [-13, -14], [0, -18], [13, -14], [15, -4]]),
    curly: at([[-15, 2], [-18, -7], [-12, -11], [-10, -18], [-2, -15], [5, -19], [10, -13], [17, -10], [15, 1], [9, -6], [0, -8], [-8, -6]]),
  }[hair]
  return [
    back ? shape(blob(back), color) : [],
    hair === 'buns' ? [shape(oval(x - 13 * s, y - 13 * s, 6 * s), color), shape(oval(x + 13 * s, y - 13 * s, 6 * s), color)] : [],
    `<path d="${line(blob(at([[-13, -2], [-9, -12], [0, -14.5], [9, -12], [13, -2], [10, 9], [0, 13], [-10, 9]])), true)}" fill="${C.skin}" stroke="${C.ink}" stroke-width="2"/>`,
    shape(blob(top), color, color, { gap: 3 }),
    hair === 'cap' ? stroke(at([[-15, -5], [0, -7], [19, -4]]), color, 3.6) : [],
    `<path d="${at([[-5, 1], [5, 1]]).map(([a, b]) => `M${r(a)} ${r(b)}v${r(2.4 * s)}`).join('')}" stroke="${C.ink}" stroke-width="${r(3 * Math.max(0.8, s))}"/>`,
    stroke(at([[-4, 6], [0, 8.4], [4, 6]]), C.ink, 1.9),
    `<path d="${at([[-9.5, 6], [9.5, 6]]).map(([a, b]) => `M${r(a - 1.8 * s)} ${r(b)}l${r(3.6 * s)} ${r(-0.6 * s)}`).join('')}" stroke="${C.pink}" stroke-width="${r(3.4 * s)}"/>`,
  ]
}
/** 身體：梯形的衣服、線條手腳。hands 是兩隻手碰到的地方。 */
function body(x, y, s, shirt, hands, legs = true) {
  const top = y + 12 * s
  const low = top + 24 * s
  return [
    legs ? [stroke([[x - 5 * s, low - 2], [x - 6 * s, low + 11 * s], [x - 10 * s, low + 12 * s]], C.ink, 2.6), stroke([[x + 5 * s, low - 2], [x + 6 * s, low + 11 * s], [x + 10 * s, low + 12 * s]], C.ink, 2.6)] : [],
    shape([[x - 7 * s, top], [x + 7 * s, top], [x + 13 * s, low], [x - 13 * s, low]], shirt),
    ...hands.map(([a, b], i) => stroke([[x + (i ? 7 : -7) * s, top + 5 * s], [(x + a) / 2 + (i ? 3 : -3), (top + b) / 2 + 5], [a, b]], C.ink, 2.6)),
  ]
}
const person = ({ x, y, s = 1, hair, color, shirt, hands, legs }) => [body(x, y, s, shirt, hands, legs), head(x, y, s, hair, color)]
/** 躲在東西後面，兩隻手扒在邊上。 */
const hold = (list) => list.map(([x, y]) => `<path d="${line(blob([[x - 4, y], [x, y - 3.5], [x + 4, y], [x, y + 3.5]]), true)}" fill="${C.skin}" stroke="${C.ink}" stroke-width="1.900"/>`)
const plate = (pts, edge, width = 2.6) => [`<path d="${line(pts, true)}" fill="#FFFFFF"/>`, trace(pts, edge, { width })]
const write = (rows, color, width = 2.4) => rows.map(([x, y, w]) => stroke([[x, y], [x + w / 3, y - 0.8], [x + (w * 2) / 3, y + 0.8], [x + w, y]], color, width))
const drops = (list, color) => `<path d="${list.map(([x, y]) => `M${x} ${y}l-2 6`).join('')}" stroke="${color}" stroke-width="3"/>`
const make = (name, parts) => { d = dice(name); return page(parts()) }
const gearOf = (x, y, big, n = 9) => Array.from({ length: n * 4 }, (_, i) => { const a = (i / (n * 4)) * Math.PI * 2; const l = i % 4 < 2 ? big : big * 0.76; return [x + l * Math.cos(a), y + l * Math.sin(a)] })

const icons = {
  chat: () => [person({ x: 26, y: 47, s: 0.92, hair: 'short', color: C.ink, shirt: C.sky, hands: [[10, 74], [45, 64]] }), person({ x: 73, y: 47, s: 0.92, hair: 'long', color: C.brown, shirt: C.pink, hands: [[55, 64], [90, 74]] }), shape(heart(50, 18, 1.35), C.red)],
  sms: () => [head(50, 29, 1.1, 'buns', C.brown), plate(box(16, 44, 68, 42, 1), C.blue, 3), stroke([[17, 45], [48, 68], [51, 68], [83, 46]], C.blue, 3, false), shape(heart(50, 68, 1.05), C.pink, C.red), hold([[24, 45], [76, 46]])],
  character: () => [scribble(blob([[36, 48], [64, 48], [88, 84], [68, 78], [50, 84], [32, 78], [12, 84]]), C.red), trace(blob([[36, 48], [64, 48], [88, 84], [68, 78], [50, 84], [32, 78], [12, 84]]), C.red), person({ x: 50, y: 36, s: 1.12, hair: 'short', color: C.brown, shirt: C.blue, hands: [[24, 64], [80, 34]] }), shape(star(50, 62, 7.5), C.yellow, null, { gap: 2.4, width: 3 }), shape(star(84, 22, 9, 0.3), C.yellow, C.orange)],
  persona: () => [person({ x: 48, y: 36, s: 1.2, hair: 'long', color: C.orange, shirt: C.green, hands: [[22, 70], [84, 34]] }), shape(heart(48, 64, 0.95), C.white, null, { gap: 2.4, width: 3 }), stroke([[86, 20], [91, 25]], C.yellow, 3), stroke([[78, 16], [79, 23]], C.yellow, 3), stroke([[92, 35], [98, 35]], C.yellow, 3)],
  worldbook: () => [head(50, 27, 1.15, 'curly', C.ink), shape([[50, 52], [30, 45], [9, 48], [9, 82], [30, 79], [50, 87]], '#CBE3F4', C.blue), shape([[50, 52], [70, 45], [91, 48], [91, 82], [70, 79], [50, 87]], '#FFF1B8', C.blue, { turn: 38 }), write([[17, 57, 24], [17, 66, 24], [59, 57, 24]], C.blue), shape(star(71, 69, 8), C.orange, null, { gap: 2.4, width: 3 }), hold([[11, 63], [89, 63]])],
  prompts: () => [person({ x: 36, y: 47, s: 0.98, hair: 'short', color: C.brown, shirt: C.orange, hands: [[14, 72], [66, 52]] }), shape(blob([[74, 12], [86, 18], [87, 31], [80, 41], [68, 41], [61, 31], [62, 18]]), C.yellow, C.orange), stroke([[69, 47], [79, 47]], C.ink, 3), stroke([[70, 52], [78, 52]], C.ink, 3), stroke([[52, 16], [57, 18]], C.orange, 3), stroke([[74, 2], [74, 6]], C.orange, 3), stroke([[92, 14], [97, 11]], C.orange, 3)],
  space: () => [shape(star(50, 64, 34, 0.08), C.yellow, C.orange), person({ x: 50, y: 34, s: 1, hair: 'cap', color: C.blue, shirt: C.red, hands: [[28, 58], [72, 58]], legs: false }), stroke([[42, 70], [38, 82]], C.ink, 2.8), stroke([[58, 70], [62, 82]], C.ink, 2.8), shape(star(14, 20, 6), C.sky), shape(star(87, 26, 7), C.pink)],
  letters: () => [shape(blob([[52, 40], [55, 24], [71, 17], [87, 24], [90, 40]]), C.red), shape(box(52, 40, 38, 30), C.red), stroke([[60, 38], [82, 38]], C.white, 4.5, false), stroke([[71, 72], [71, 92]], C.brown, 6, false), person({ x: 28, y: 42, s: 1, hair: 'buns', color: C.ink, shirt: C.yellow, hands: [[8, 66], [52, 46]] }), plate(box(43, 38, 19, 13, 2), C.blue, 2.2), stroke([[44, 39], [52, 46], [61, 41]], C.blue, 2)],
  wallet: () => [head(50, 27, 1.12, 'curly', C.brown), shape(oval(82, 28, 9), C.yellow, C.orange, { gap: 2.8 }), stroke([[82, 24], [82, 32]], C.orange, 2.6, false), shape(blob([[14, 48], [50, 45], [86, 48], [88, 68], [85, 88], [50, 91], [15, 88], [12, 68]]), C.green), stroke([[18, 55], [50, 52], [82, 55]], C.white, 2.4), shape(box(64, 62, 26, 14, 1), C.yellow, C.orange, { gap: 3 }), `<path d="M71 69v.01" stroke="${C.orange}" stroke-width="4.600"/>`, hold([[26, 48], [72, 48]])],
  diary: () => [head(50, 28, 1.14, 'long', C.brown), shape(box(24, 44, 52, 44, 1), C.pink, C.red), shape(heart(50, 66, 1.5), C.red, null, { gap: 2.8, width: 3.4 }), stroke([[33, 45], [33, 88]], C.red, 3, false), hold([[24, 60], [76, 61]])],
  notes: () => [plate(box(48, 20, 42, 56, 2), C.sky), write([[55, 34, 27], [55, 45, 27], [55, 56, 18]], C.sky), person({ x: 28, y: 42, s: 1, hair: 'short', color: C.orange, shirt: C.purple, hands: [[10, 68], [50, 66]] }), shape([[46, 80], [74, 52], [82, 60], [54, 88], [44, 90]], C.yellow, C.brown, { gap: 3 }), stroke([[44, 90], [48, 86]], C.ink, 4)],
  games: () => [head(50, 28, 1.12, 'cap', C.green), shape(blob([[26, 48], [50, 51], [74, 48], [88, 64], [87, 86], [74, 84], [64, 72], [36, 72], [26, 84], [13, 86], [12, 64]]), C.purple), stroke([[31, 54], [31, 66]], C.white, 4, false), stroke([[25, 60], [37, 60]], C.white, 4, false), `<path d="M66 64v.01M75 57v.01" stroke="${C.yellow}" stroke-width="7"/>`, hold([[15, 58], [85, 58]])],
  music: () => [person({ x: 46, y: 43, s: 1.08, hair: 'short', color: C.ink, shirt: C.yellow, hands: [[22, 78], [72, 74]] }), stroke([[29, 42], [32, 24], [46, 18], [60, 24], [63, 42]], C.red, 4.6), shape(oval(29, 46, 5, 7), C.red), shape(oval(63, 46, 5, 7), C.red), stroke([[82, 40], [82, 18], [94, 14], [94, 34]], C.blue, 3.2, false), shape(oval(78, 41, 4.5, 3.6), C.blue), shape(oval(90, 35, 4.5, 3.6), C.blue)],
  weather: () => [shape(oval(18, 18, 9), C.yellow, C.orange), stroke([[18, 2], [18, 5]], C.orange, 3), stroke([[4, 18], [1, 18]], C.orange, 3), stroke([[31, 9], [34, 6]], C.orange, 3), person({ x: 52, y: 55, s: 0.86, hair: 'long', color: C.brown, shirt: C.yellow, hands: [[30, 82], [72, 60]] }), stroke([[72, 72], [70, 24]], C.brown, 3), shape(blob([[34, 38], [42, 18], [66, 8], [88, 22], [96, 42], [82, 37], [68, 41], [50, 36]]), C.sky, C.blue), drops([[14, 48], [26, 62], [12, 78], [90, 56], [94, 76]], C.sky)],
  calendar: () => [head(50, 27, 1.12, 'buns', C.ink), plate(box(18, 44, 64, 46, 1), C.red, 3), shape(box(18, 44, 64, 12, 1), C.red), `<path d="M30 66v.01M43 66v.01M56 66v.01M69 66v.01M30 78v.01M43 78v.01M69 78v.01" stroke="${C.sky}" stroke-width="6.500"/>`, shape(heart(56, 78, 0.9), C.pink, null, { gap: 2.2, width: 3 }), hold([[18, 58], [82, 59]])],
  pomodoro: () => [shape(blob([[50, 40], [72, 38], [90, 54], [87, 78], [66, 92], [34, 92], [13, 78], [10, 54], [28, 38]]), C.red, C.red, { gap: 3.6, width: 4.4 }), head(50, 28, 1.06, 'short', C.brown), stroke([[50, 48], [40, 54]], C.green, 4), stroke([[50, 48], [60, 54]], C.green, 4), stroke([[50, 48], [50, 58]], C.green, 4), hold([[27, 58], [73, 58]]), stroke([[50, 82], [50, 70], [59, 74]], C.white, 3.4, false)],
  'photo-wall': () => [person({ x: 50, y: 31, s: 1.1, hair: 'curly', color: C.orange, shirt: C.green, hands: [[25, 66], [75, 66]] }), shape(box(22, 50, 56, 33, 1), C.ink, C.ink, { gap: 3.2 }), shape(box(33, 43, 14, 8), C.ink), `<path d="${line(oval(50, 67, 12), true)}" fill="${C.white}" stroke="${C.sky}" stroke-width="4"/>`, shape(oval(50, 67, 6.5), C.blue), `<path d="M70 57v.01" stroke="${C.red}" stroke-width="5.500"/>`],
  'his-phone': () => [plate(box(22, 8, 56, 84, 1), C.ink, 4), scribble(box(27, 17, 46, 62), '#CBE3F4', { gap: 3.6 }), person({ x: 50, y: 44, s: 0.96, hair: 'short', color: C.ink, shirt: C.blue, hands: [[33, 70], [67, 42]], legs: false }), shape(heart(66, 27, 0.8), C.red, null, { gap: 2.2, width: 3 }), stroke([[45, 86], [55, 86]], C.ink, 3)],
  store: () => [person({ x: 40, y: 32, s: 1.12, hair: 'long', color: C.orange, shirt: C.sky, hands: [[14, 58], [72, 52]] }), stroke([[64, 58], [67, 46], [78, 46], [81, 58]], C.brown, 3), shape([[58, 57], [87, 57], [92, 90], [54, 90]], C.pink, C.red), shape(star(73, 74, 8), C.yellow, null, { gap: 2.4, width: 3 }), shape([[4, 62], [22, 62], [24, 84], [2, 84]], C.green)],
  settings: () => [head(50, 26, 1.08, 'cap', C.orange), scribble(gearOf(50, 65, 29), C.sky, { gap: 3.6, width: 4.4 }), trace(gearOf(50, 65, 29), C.blue, { width: 2.6 }), `<path d="${line(oval(50, 65, 10), true)}" fill="${C.white}" stroke="${C.blue}" stroke-width="3"/>`, hold([[26, 50], [74, 50]])],
  beautify: () => [stroke([[6, 34], [30, 8], [66, 6], [95, 32]], C.red, 5.5), stroke([[12, 40], [33, 16], [64, 14], [88, 38]], C.yellow, 5.5), stroke([[18, 46], [36, 24], [62, 22], [81, 44]], C.sky, 5.5), person({ x: 46, y: 49, s: 0.96, hair: 'buns', color: C.brown, shirt: C.purple, hands: [[20, 76], [76, 64]] }), stroke([[70, 78], [84, 50]], C.brown, 4, false), shape(blob([[82, 52], [87, 40], [93, 46], [88, 55]]), C.red)],
  help: () => [person({ x: 38, y: 44, s: 1.05, hair: 'short', color: C.ink, shirt: C.red, hands: [[14, 78], [60, 18]] }), stroke([[68, 28], [70, 17], [80, 13], [90, 18], [90, 29], [81, 37], [80, 47]], C.blue, 6.4), `<path d="M80 60v.01" stroke="${C.blue}" stroke-width="8.500"/>`],
  sun: () => [shape(oval(50, 50, 22), C.yellow, C.orange), Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return stroke([[50 + 30 * Math.cos(a), 50 + 30 * Math.sin(a)], [50 + 42 * Math.cos(a), 50 + 42 * Math.sin(a)]], C.orange, 4.4, false) }), `<path d="M43 46v3M57 46v3" stroke="${C.ink}" stroke-width="4"/>`, stroke([[42, 56], [50, 61], [58, 56]], C.ink, 2.6)],
  house: () => [shape(box(24, 46, 52, 44), C.yellow, C.brown), shape([[14, 48], [50, 14], [86, 48]], C.red), shape(box(44, 64, 14, 26), C.brown), plate(box(30, 56, 10, 11), C.blue, 2.2), plate(box(62, 56, 10, 11), C.blue, 2.2), stroke([[6, 91], [94, 91]], C.green, 5)],
  flower: () => [stroke([[50, 48], [52, 70], [50, 94]], C.green, 5), shape(blob([[51, 78], [66, 66], [72, 72], [60, 82]]), C.green), Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return shape(oval(50 + 17 * Math.cos(a), 34 + 17 * Math.sin(a), 9.5), C.pink) }), shape(oval(50, 34, 9), C.yellow, C.orange)],
  cat: () => [shape(blob([[22, 34], [20, 10], [38, 22], [62, 22], [80, 10], [78, 34], [84, 56], [68, 76], [32, 76], [16, 56]]), C.orange), `<path d="M38 46v5M62 46v5" stroke="${C.ink}" stroke-width="5"/>`, stroke([[42, 58], [46, 62], [50, 58], [54, 62], [58, 58]], C.ink, 2.6), stroke([[10, 50], [24, 54]], C.ink, 2.2), stroke([[10, 62], [24, 60]], C.ink, 2.2), stroke([[90, 50], [76, 54]], C.ink, 2.2), stroke([[90, 62], [76, 60]], C.ink, 2.2)],
  rainbow: () => [[C.red, 40], [C.orange, 33.5], [C.yellow, 27], [C.green, 20.5], [C.sky, 14]].map(([c, l]) => stroke(Array.from({ length: 9 }, (_, i) => [50 - l * Math.cos((i / 8) * Math.PI), 66 - l * Math.sin((i / 8) * Math.PI)]), c, 6)).concat([shape(blob([[2, 72], [12, 62], [24, 66], [30, 76], [16, 82]]), '#CBE3F4', C.sky), shape(blob([[70, 76], [76, 66], [90, 62], [98, 74], [84, 82]]), '#CBE3F4', C.sky)]),
  balloon: () => [stroke([[34, 52], [44, 74], [50, 92]], C.ink, 2.2), stroke([[66, 48], [56, 72], [50, 92]], C.ink, 2.2), shape(oval(34, 32, 16, 20), C.red), shape(oval(66, 28, 16, 20), C.sky, C.blue)],
}
save('crayon', Object.fromEntries(Object.entries(icons).map(([name, parts]) => [name, make(name, parts)])))

d = dice('decor')
save('crayon-decor', {
  // 時鐘旁邊的：太陽下揮手的小人。
  mascot: page([shape(oval(94, 14, 10), C.yellow, C.orange), stroke([[78, 14], [74, 14]], C.orange, 3), stroke([[84, 26], [81, 30]], C.orange, 3), stroke([[96, 30], [97, 35]], C.orange, 3), stroke([[4, 103], [40, 100], [76, 102], [108, 100]], C.green, 5), person({ x: 52, y: 44, s: 1.3, hair: 'short', color: C.brown, shirt: C.sky, hands: [[20, 78], [90, 44]] }), stroke([[16, 102], [17, 90]], C.green, 3), shape(oval(17, 85, 5.5), C.pink, C.red)], 112, 108),
  sun: page([shape(oval(26, 26, 12), C.yellow, C.orange), Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return stroke([[26 + 17 * Math.cos(a), 26 + 17 * Math.sin(a)], [26 + 23 * Math.cos(a), 26 + 23 * Math.sin(a)]], C.orange, 3, false) })], 52, 52),
  peek: page([head(32, 24, 1.05, 'buns', C.brown), hold([[13, 41], [51, 41]])], 64, 44),
  flowers: page([[12, C.pink, 20], [34, C.yellow, 12], [56, C.sky, 22]].map(([x, c, y]) => [stroke([[x, y], [x + 1, 46]], C.green, 3), Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return `<path d="M${r(x + 5 * Math.cos(a))} ${r(y + 5 * Math.sin(a))}v.01" stroke="${c}" stroke-width="7"/>` }), `<path d="M${x} ${y}v.01" stroke="${C.orange}" stroke-width="5"/>`]), 68, 48),
  hearts: page([shape(heart(18, 24, 1.3), C.red), shape(heart(42, 14, 0.8), C.pink)], 56, 38),
})
/** 還沒放頭像時的六張臉；要小於 4 KB，顏色塗得疏一點。 */
const FACES = [['short', C.brown, '#CBE3F4'], ['long', C.orange, '#FFE9A8'], ['buns', C.ink, '#FBD0DC'], ['cap', C.green, '#FFE1C6'], ['curly', C.purple, '#D8EFD2'], ['short', C.blue, '#E6DAF5']]
/** 音樂封面：一張圖一個東西，底也是塗的。 */
const cover = (back, parts) => svg(`<path d="M0 0H100V100H0Z" fill="${back}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${parts.flat(9).join('')}</g>`)
const wide = { gap: 5, width: 5.6 }
const rays = (x, y, a, n) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return stroke([[x + a * Math.cos(t), y + a * Math.sin(t)], [x + a * 1.45 * Math.cos(t), y + a * 1.45 * Math.sin(t)]], C.orange, 5, false) })
d = dice('covers')
const COVERS = [
  cover('#CDE8F8', [shape(oval(50, 50, 22), C.yellow, C.orange, wide), rays(50, 50, 29, 8)]),
  cover('#FBD6E0', [shape(heart(50, 52, 4.6), C.red, C.red, wide)]),
  cover('#2F4E9E', [shape(star(38, 42, 22), C.yellow, null, wide), shape(star(74, 68, 13, 0.4), C.pink, null, wide), `<path d="M74 24v.01M22 78v.01M52 82v.01" stroke="#FFFFFF" stroke-width="6"/>`]),
  cover('#FFF1C4', [shape(blob([[26, 40], [24, 18], [40, 28], [60, 28], [76, 18], [74, 40], [78, 60], [64, 76], [36, 76], [22, 60]]), C.orange, C.orange, wide), `<path d="M41 50v5M59 50v5" stroke="${C.ink}" stroke-width="5"/>`, stroke([[44, 62], [50, 66], [56, 62]], C.ink, 3)]),
  cover('#FFFDF6', [[C.red, 44], [C.orange, 36], [C.yellow, 28], [C.sky, 20]].map(([c, l]) => stroke(Array.from({ length: 9 }, (_, i) => [50 - l * Math.cos((i / 8) * Math.PI), 74 - l * Math.sin((i / 8) * Math.PI)]), c, 7.5))),
  cover('#D3EDCB', [stroke([[50, 48], [51, 74], [50, 98]], C.green, 6), Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 - 1.5; return shape(oval(50 + 17 * Math.cos(a), 40 + 17 * Math.sin(a), 10), C.pink, null, wide) }), shape(oval(50, 40, 8), C.yellow, C.orange)]),
  cover('#E5D8F5', [shape(blob([[14, 58], [24, 44], [38, 46], [50, 32], [68, 38], [74, 50], [88, 56], [84, 70], [18, 70]]), '#FFFFFF', C.purple, wide), `<path d="M34 80l-4 12M52 80l-4 12M70 80l-4 12" stroke="${C.sky}" stroke-width="5.500"/>`]),
  cover('#FFE4C9', [stroke([[38, 76], [38, 30], [74, 20], [74, 66]], C.ink, 5.5, false), shape(oval(29, 77, 10, 8), C.red, C.red, wide), shape(oval(65, 67, 10, 8), C.blue, C.blue, wide)]),
]
save('crayon-faces', Object.fromEntries(COVERS.map((art, i) => [`cover-${i + 1}`, art])))
save('crayon-faces', Object.fromEntries(FACES.map(([hair, color, back], i) => { d = dice(`face${i}`); return [`avatar-${i + 1}`, svg(`<path d="M0 0H100V100H0Z" fill="${back}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${head(50, 54, 2.1, hair, color).flat(9).join('')}</g>`)] })))
