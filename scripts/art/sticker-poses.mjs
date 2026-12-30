// 內建表情包的每一個動作。t 是 0～1 的循環進度，頭尾要接得上，所以都用 sin。
const [INK, FUR, PINK, EAR, STAR] = ['#5A4650', '#FFFDFB', '#FFB3BF', '#FFD3DA', '#FFCB4D']
const TAU = Math.PI * 2
const wave = (t, n = 1, off = 0) => Math.sin((t * n + off) * TAU)
const n1 = (n) => Math.round(n * 10) / 10
const st = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`
const path = (d, fill = 'none', w = 5, more = '') => `<path d="${d}" fill="${fill}" ${st(w)} ${more}/>`
const plain = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const at = (x, y, body, { turn = 0, s = 1, sx = s, sy = s } = {}) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})">${body}</g>`

// ---- 眼睛、嘴巴。原點在臉的中間。
const X = 21
const both = (f) => f(-X) + f(X)
const shine = (x, y) => `<circle cx="${x - 1.6}" cy="${y - 3}" r="2.300" fill="#fff"/>`
const EYES = {
  dot: () => both((x) => `<ellipse cx="${x}" cy="0" rx="5.200" ry="7" fill="${INK}"/>${shine(x, 0)}`),
  happy: () => both((x) => path(`M${x - 8} 3Q${x} -8 ${x + 8} 3`)),
  sleep: () => both((x) => path(`M${x - 8} -1Q${x} 7 ${x + 8} -1`)),
  squeeze: () => path(`M${-X - 8} -7L${-X + 6} 0L${-X - 8} 7M${X + 8} -7L${X - 6} 0L${X + 8} 7`),
  flat: () => both((x) => path(`M${x - 8} 0H${x + 8}`)),
  half: () => both((x) => `<path d="M${x - 8} -1A8 8 0 0 0 ${x + 8} -1Z" fill="${INK}"/>${path(`M${x - 10} -2H${x + 10}`)}`),
  wide: () => both((x) => `<circle cx="${x}" cy="0" r="10" fill="#fff" ${st(4.5)}/><circle cx="${x}" cy="0" r="2.600" fill="${INK}"/>`),
  wink: () => `<ellipse cx="${-X}" cy="0" rx="5.200" ry="7" fill="${INK}"/>${shine(-X, 0)}${path(`M${X - 8} 3Q${X} -8 ${X + 8} 3`)}`,
  heart: (t) => both((x) => at(x, 1, plain('M0 9C-13 0 -10 -10 -4.500 -9Q-1 -8.500 0 -4Q1 -8.500 4.500 -9C10 -10 13 0 0 9Z', '#F2657C'), { s: 1 + 0.12 * wave(t, 2) })),
  wet: () => both((x) => `<ellipse cx="${x}" cy="0" rx="8" ry="9.500" fill="${INK}"/><circle cx="${x - 2.500}" cy="-3.500" r="3.200" fill="#fff"/><circle cx="${x + 2.800}" cy="3" r="1.900" fill="#fff"/><path d="M${x - 5} 6Q${x} 10 ${x + 5} 6" stroke="#9BD3F5" stroke-width="2.500" fill="none" stroke-linecap="round"/>`),
  star: (t) => both((x) => at(x, 0, plain(starD(10), STAR, st(3)), { turn: 10 * wave(t), s: 1 + 0.08 * wave(t, 2) })),
  angry: () => both((x) => `<ellipse cx="${x}" cy="1" rx="5" ry="6" fill="${INK}"/>`) + path(`M${-X - 10} -13L${-X + 7} -7M${X + 10} -13L${X - 7} -7`, 'none', 5),
  side: () => both((x) => `<ellipse cx="${x + 4}" cy="0" rx="5.200" ry="7" fill="${INK}"/>${shine(x + 4, 0)}`),
}
const MOUTH = {
  cat: () => path('M-8 0Q-4 6 0 0Q4 6 8 0', 'none', 4.5),
  smile: () => path('M-8 -1Q0 8 8 -1', 'none', 4.5),
  open: () => `${path('M-12 -3Q0 -6 12 -3Q11 15 0 15Q-11 15 -12 -3Z', '#8C3B4A', 4.5)}${plain('M-7 10Q0 3 7 10Q4 13 0 13Q-4 13 -7 10Z', '#FF9BA8')}`,
  o: (t = 0) => `<ellipse cx="0" cy="4" rx="5" ry="${n1(6 + wave(t))}" fill="#8C3B4A" ${st(4)}/>`,
  wavy: () => path('M-11 3Q-7 -3 -3 2T5 2T12 0', 'none', 4.5),
  frown: () => path('M-8 6Q0 -3 8 6', 'none', 4.5),
  wail: (t) => `${path(`M-14 -2Q0 -10 14 -2Q15 ${n1(16 + 2 * wave(t, 2))} 0 ${n1(17 + 2 * wave(t, 2))}Q-15 ${n1(16 + 2 * wave(t, 2))} -14 -2Z`, '#8C3B4A', 4.5)}${plain('M-8 11Q0 4 8 11Q4 15 0 15Q-4 15 -8 11Z', '#FF9BA8')}`,
  kiss: () => path('M-3 -4Q5 -3 0 2Q6 4 -3 8', 'none', 4.5),
  flat: () => path('M-7 3H7', 'none', 4.5),
  pout: () => path('M-6 5Q0 -1 6 5', 'none', 4.5),
  smirk: () => path('M-6 3Q3 6 9 -3', 'none', 4.5),
}
function starD(r) {
  return `M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const k = i % 2 ? r * 0.52 : r; return `${n1(k * Math.cos(a))} ${n1(k * Math.sin(a))}` }).join('L')}Z`
}
const blush = (o = 0.75) => both((x) => `<ellipse cx="${x * 1.72}" cy="12" rx="8.500" ry="5.500" fill="${PINK}" opacity="${o}"/>`)

/** 頭：耳朵從頭頂兩側垂下來。ear：耳朵揚起幾度。 */
function head({ x = 100, y = 84, turn = 0, eyes = 'dot', mouth = 'cat', ear = 0, red = 0.75, t = 0, s = 1, over = '', fy = 0 }) {
  const flap = (side) => at(side * 40, -34, path(`M0 0Q${side * 22} -8 ${side * 30} 16Q${side * 36} 44 ${side * 22} 58Q${side * 9} 64 ${side * 3} 44Q${side * -3} 20 0 0Z`, FUR) + plain(`M${side * 10} 10Q${side * 20} 10 ${side * 23} 28Q${side * 25} 44 ${side * 18} 49Q${side * 11} 48 ${side * 10} 30Z`, EAR), { turn: -side * ear })
  return at(x, y, `${path('M0 -47Q56 -47 57 2Q57 44 0 44Q-57 44 -57 2Q-56 -47 0 -47Z', FUR)}${flap(-1)}${flap(1)}${plain('M-41 -36Q-30 -48 0 -47Q30 -48 41 -36Q24 -42 0 -42Q-24 -42 -41 -36Z', FUR)}${path('M-6 -46Q-8 -57 1 -60M3 -46Q3 -54 11 -56', 'none', 4.5)}${at(-36, -33, plain(starD(11), STAR, st(4)), { turn: -14 })}<g transform="translate(0 ${6 + fy})">${blush(red)}${EYES[eyes](t)}<g transform="translate(0 13)">${MOUTH[mouth](t)}</g></g>${over}`, { turn, s })
}
/** 身體和兩隻腳。 */
const body = ({ x = 100, y = 146, sx = 1, sy = 1, feet = true } = {}) => at(x, y, `${feet ? `${path('M-24 26Q-28 40 -14 40Q-3 40 -4 28Z', FUR)}${path('M24 26Q28 40 14 40Q3 40 4 28Z', FUR)}` : ''}${path('M-26 -22Q-38 8 -30 24Q-24 34 0 34Q24 34 30 24Q38 8 26 -22Z', FUR)}`, { sx, sy })
/** 手臂：從 a 到 b 的一條短短的圓棒。 */
const arm = (x1, y1, x2, y2, bend = 0) => {
  const [mx, my] = [(x1 + x2) / 2 - (y2 - y1) * bend, (y1 + y2) / 2 + (x2 - x1) * bend]
  const d = `M${n1(x1)} ${n1(y1)}Q${n1(mx)} ${n1(my)} ${n1(x2)} ${n1(y2)}`
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="24" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${FUR}" stroke-width="14.500" stroke-linecap="round"/>`
}
const heart = (x, y, s, fill = '#FF7D92', turn = 0) => at(x, y, path('M0 12C-17 0 -13 -13 -6 -12Q-1 -11 0 -5Q1 -11 6 -12C13 -13 17 0 0 12Z', fill, 4.5 / s), { s, turn })
const star = (x, y, r, turn = 0) => at(x, y, plain(starD(r), STAR, st(r < 8 ? 2.6 : 4)), { turn })
const drop = (x, y, s = 1, turn = 0) => at(x, y, path('M0 -10Q9 2 7 7Q5 13 0 13Q-5 13 -7 7Q-9 2 0 -10Z', '#A9DDF8', 4 / s), { s, turn })
const text = (x, y, d, w = 6, c = INK) => at(x, y, `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`)
/** 外面一圈白邊，像剪下來的貼紙；放在什麼背景上都看得清楚。 */
const sticker = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="240" height="240"><defs><filter id="cut" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="4.500" result="fat"/><feGaussianBlur in="fat" stdDeviation=".8" result="soft"/><feComponentTransfer in="soft" result="edge"><feFuncA type="linear" slope="3" intercept="-.8"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite in2="edge" operator="in" result="white"/><feMerge><feMergeNode in="white"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#cut)">${inner}</g></svg>`
const Z = 'M-7 -7H7L-7 7H7'
const loop = (t, off = 0) => (t + off) % 1

export const POSES = {
  hug: (t) => { const o = 1 + 0.05 * wave(t); return sticker(`${body({ sx: 1 + 0.02 * wave(t) })}${head({ eyes: 'happy', mouth: 'open', ear: 8 + 5 * wave(t), t, y: 82 + 1.5 * wave(t) })}${arm(76, 134, 100 - 66 * o, 112 - 6 * wave(t), -0.15)}${arm(124, 134, 100 + 66 * o, 112 - 6 * wave(t), 0.15)}${heart(38, 44, 0.8 + 0.12 * wave(t, 1, 0.3), '#FF9DAE', -14)}${heart(168, 34, 0.6 + 0.1 * wave(t, 1, 0.6), '#FF9DAE', 12)}`) },
  kiss: (t) => { const k = loop(t); return sticker(`${body()}${head({ eyes: 'happy', mouth: 'kiss', red: 1, turn: 5 + 3 * wave(t), ear: 4 + 4 * wave(t), t })}${arm(78, 140, 88, 126, 0.2)}${arm(122, 140, 112, 126, -0.2)}<g opacity="${n1(k < 0.85 ? 1 : (1 - k) / 0.15)}">${heart(128 + 40 * k, 98 - 60 * k, 0.45 + 0.75 * k)}</g>`) },
  love: (t) => sticker(`${body()}${head({ eyes: 'heart', mouth: 'open', ear: 8 + 4 * wave(t, 2), t, y: 80 })}${heart(100, 150, 1.75 + 0.1 * wave(t, 2))}${arm(66, 142, 78, 158, 0.3)}${arm(134, 142, 122, 158, -0.3)}`),
  cry: (t) => sticker(`${body()}${head({ eyes: 'squeeze', mouth: 'wail', y: 86 + 1.5 * wave(t, 2), ear: -3, t })}${[0, 0.5].map((o) => { const k = loop(t, o); return `${drop(46 - 26 * k, 94 + 60 * k, 0.8 + 0.4 * k, 25)}${drop(154 + 26 * k, 94 + 60 * k, 0.8 + 0.4 * k, -25)}` }).join('')}${arm(74, 142, 66, 158)}${arm(126, 142, 134, 158)}`),
  hurt: (t) => sticker(`${body({ sy: 0.96, y: 148 })}${head({ eyes: 'wet', mouth: 'wavy', y: 90 + wave(t), turn: 2 * wave(t), ear: -6, t })}${arm(76, 146, 94, 152, -0.2)}${arm(124, 146, 106, 152, 0.2)}${drop(66, 112 + 8 * loop(t), 0.6)}`),
  angry: (t) => sticker(`${body()}${head({ eyes: 'angry', mouth: 'pout', red: 1, x: 100 + 1.4 * wave(t, 4), ear: 14 + 6 * wave(t, 2), t })}${arm(74, 140, 60, 152, 0.4)}${arm(126, 140, 140, 152, -0.4)}${at(156, 34, `<path d="M-14 -5Q-5 -5 -5 -14M14 -5Q5 -5 5 -14M-14 5Q-5 5 -5 14M14 5Q5 5 5 14" fill="none" stroke="#EE5A6C" stroke-width="6" stroke-linecap="round"/>`, { s: 1 + 0.12 * wave(t, 2) })}`),
  shy: (t) => sticker(`${body()}${head({ eyes: 'sleep', mouth: 'cat', red: 1, turn: 4 * wave(t), ear: 2 + 3 * wave(t), t })}${arm(72, 142, 58, 104, 0.1)}${arm(128, 142, 142, 104, -0.1)}${text(40, 36, 'M-8 0L-14 -8M2 -6L0 -16', 5, '#F2657C')}${text(160, 36, 'M8 0L14 -8M-2 -6L0 -16', 5, '#F2657C')}`),
  laugh: (t) => sticker(`${body({ y: 146 + 2 * wave(t, 2) })}${head({ eyes: 'squeeze', mouth: 'open', turn: -7 + 2 * wave(t, 2), y: 82 + 3 * wave(t, 2), ear: 10 + 6 * wave(t, 2), t })}${arm(76, 140, 92, 156, -0.3)}${arm(124, 140, 112, 158, 0.3)}${drop(38, 78, 0.6, 40)}${drop(164, 66, 0.6, -40)}`),
  happy: (t) => { const j = Math.abs(wave(t)); return sticker(`<ellipse cx="100" cy="188" rx="${n1(34 - 10 * j)}" ry="4" fill="${INK}" opacity=".22"/><g transform="translate(0 ${n1(-12 * j)})">${body()}${head({ eyes: 'happy', mouth: 'open', ear: 6 + 22 * j, t })}${arm(76, 134, 48, 112 - 8 * j, 0.15)}${arm(124, 134, 152, 112 - 8 * j, -0.15)}</g>${star(30, 58, 9, 40 * t * 1.8)}${star(172, 52, 11, -72 * t)}`) },
  sleepy: (t) => sticker(`${body()}${head({ eyes: 'sleep', mouth: 'o', turn: 7 + 4 * wave(t), y: 86 + 2 * wave(t), ear: -4, t })}${arm(126, 140, 138, 110 + 3 * wave(t), 0.1)}${arm(74, 142, 68, 160)}${drop(62, 104, 0.55)}${text(162, 40, Z, 6)}`),
  night: (t) => sticker(`${path('M14 128Q12 120 20 118H180Q188 120 186 128L190 178Q190 188 180 188H20Q10 188 10 178Z', '#A9B6F2')}${path('M30 118Q34 74 100 74Q166 74 170 118Z', '#FFF3D6')}${head({ y: 92, eyes: 'sleep', mouth: 'smile', ear: -2, t, s: 0.92 })}${path(`M12 132Q56 ${n1(118 + 3 * wave(t))} 100 ${n1(128 + 3 * wave(t))}T188 132L190 178Q190 188 180 188H20Q10 188 10 178Z`, '#A9B6F2')}${plain('M40 152a6 6 0 1 0 12 0a6 6 0 1 0-12 0M92 166a6 6 0 1 0 12 0a6 6 0 1 0-12 0M146 150a6 6 0 1 0 12 0a6 6 0 1 0-12 0', '#D9E0FF')}${[0, 0.5].map((o) => { const k = loop(t, o); return `<g opacity="${n1(Math.sin(k * Math.PI))}">${at(150 + 16 * k, 56 - 34 * k, `<path d="${Z}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`, { s: 0.7 + 0.5 * k })}</g>` }).join('')}${at(38, 36, path('M12 6A15 15 0 1 1 -4 -14A12 12 0 0 0 12 6Z', STAR, 4.5), { turn: 6 * wave(t) })}`),
  morning: (t) => sticker(`${at(100, 80, `${Array.from({ length: 12 }, (_, i) => `<path d="M0 -66V-${n1(73 + 3 * wave(t, 1, i / 12))}" stroke="${STAR}" stroke-width="8" stroke-linecap="round" transform="rotate(${i * 30})"/>`).join('')}<circle r="56" fill="#FFE59A" ${st(5)}/>`)}${body({ y: 152 })}${head({ y: 98, eyes: 'happy', mouth: 'open', ear: 6 + 5 * wave(t), t, s: 0.9 })}${arm(76, 144, 48, 138 - 6 * wave(t), 0.1)}${arm(124, 144, 154, 122 + 10 * wave(t, 2), -0.15)}`),
  ok: (t) => sticker(`${body()}${head({ eyes: 'wink', mouth: 'smile', turn: -4 + 2 * wave(t), ear: 4 + 4 * wave(t), t })}${arm(74, 142, 66, 158)}${arm(126, 138, 156, 118 + 2 * wave(t), -0.1)}${at(164, 92, `<circle r="11" fill="none" stroke="${INK}" stroke-width="15"/><circle r="11" fill="none" stroke="${FUR}" stroke-width="6.500"/>${['M4 -12L10 -28', 'M10 -8L22 -20', 'M13 -1L28 -8'].map((d) => `<path d="${d}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>`).join('')}${['M4 -12L10 -28', 'M10 -8L22 -20', 'M13 -1L28 -8'].map((d) => `<path d="${d}" stroke="${FUR}" stroke-width="5.500" stroke-linecap="round"/>`).join('')}`, { turn: 4 * wave(t), s: 0.9 })}`),
  what: (t) => sticker(`${body()}${head({ x: 94, eyes: 'dot', mouth: 'o', turn: 10 + 3 * wave(t), ear: 3, t })}${arm(126, 140, 118, 122, 0.2)}${arm(74, 142, 66, 158)}${at(170, 36 + 3 * wave(t), `<path d="M-10 -10Q-9 -22 2 -22Q13 -21 12 -10Q11 -3 2 1V8M2 20V20.100" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`, { turn: 8 + 6 * wave(t) })}`),
  dots: (t) => sticker(`${body()}${head({ eyes: 'flat', mouth: 'flat', red: 0.4, ear: -3, t })}${arm(74, 142, 66, 160)}${arm(126, 142, 134, 160)}${path('M128 14H180Q190 14 190 24V36Q190 46 180 46H156L146 56V46H128Q118 46 118 36V24Q118 14 128 14Z', '#fff', 4.5)}${[0, 1, 2].map((i) => `<circle cx="${138 + i * 16}" cy="${n1(30 - 4 * Math.max(0, wave(t, 1, -i * 0.18)))}" r="4" fill="${INK}"/>`).join('')}`),
  shock: (t) => sticker(`${Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; const k = 88 + 4 * wave(t, 2, i / 2); return Math.sin(a) > 0.8 ? '' : `<path d="M${n1(100 + k * Math.cos(a))} ${n1(94 + k * Math.sin(a))}L${n1(100 + 98 * Math.cos(a))} ${n1(94 + 98 * Math.sin(a))}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` }).join('')}${body({ sx: 0.9 })}${head({ eyes: 'wide', mouth: 'o', red: 0.5, x: 100 + 1.2 * wave(t, 4), ear: 34 + 4 * wave(t, 2), t, s: 0.92 })}${arm(78, 142, 58, 122, 0.2)}${arm(122, 142, 142, 122, -0.2)}`),
  tired: (t) => sticker(`<ellipse cx="104" cy="172" rx="82" ry="7" fill="${INK}" opacity=".16"/>${at(152, 146 + wave(t), path('M-34 -26Q10 -34 26 -8Q34 18 18 24H-34Z', FUR))}${path('M168 164Q190 160 188 172Q184 176 168 174Z', FUR)}${head({ x: 78, y: 126 + 1.5 * wave(t), turn: -4, eyes: 'flat', mouth: 'wavy', red: 0.5, ear: -8, t })}${arm(118, 160, 134, 168)}${[0, 0.5].map((o) => { const k = loop(t, o); return `<g opacity="${n1(Math.sin(k * Math.PI) * 0.9)}">${text(54 + 40 * o, 60 - 24 * k, 'M0 14Q-8 7 0 0T0 -14', 5, '#A99AA3')}</g>` }).join('')}`),
  cheer: (t) => sticker(`${body({ y: 146 + 2 * Math.abs(wave(t)) })}${head({ eyes: 'star', mouth: 'open', ear: 10 + 8 * wave(t, 2), y: 84 + 2 * Math.abs(wave(t)), t })}${arm(74, 138, 38, 118 - 14 * Math.max(0, wave(t)), 0.2)}${arm(126, 138, 162, 118 - 14 * Math.max(0, -wave(t)), -0.2)}${at(36, 96 - 14 * Math.max(0, wave(t)), pom('#FF9DAE'))}${at(164, 96 - 14 * Math.max(0, -wave(t)), pom('#8FC7F4'))}`),
  miss: (t) => sticker(`${path('M118 12H176Q190 12 190 26V44Q190 58 176 58H146L134 70L132 58H118Q104 58 104 44V26Q104 12 118 12Z', '#fff', 4.5)}${heart(147, 36, 0.95 + 0.1 * wave(t, 2))}${body({ x: 92, y: 154, sx: 0.94, sy: 0.94 })}${head({ x: 86, y: 102, eyes: 'side', mouth: 'pout', turn: 4 + 2 * wave(t), ear: -2 + 3 * wave(t), t, s: 0.88 })}${arm(72, 154, 60, 138, 0.1)}${arm(110, 154, 118, 138, -0.1)}`),
  pat: (t) => sticker(`${body({ sy: 0.96, y: 148 })}${head({ eyes: 'happy', mouth: 'cat', red: 1, y: 92 + 3 * Math.max(0, wave(t)), ear: -4 - 3 * wave(t), t })}${arm(76, 146, 92, 154, -0.2)}${arm(124, 146, 108, 154, 0.2)}${at(116 + 8 * wave(t, 1, 0.25), 38 + 4 * Math.max(0, wave(t)), path('M62 -38Q40 -34 24 -20Q6 -22 -14 -10Q-26 -2 -22 6Q-18 12 -6 8Q-2 16 10 12Q18 18 28 10Q40 8 66 -4Z', '#FFE3D3'), { turn: 3 * wave(t) })}`),
  eat: (t) => sticker(`${head({ y: 78, eyes: 'happy', mouth: 'o', red: 1, ear: 3 + 3 * wave(t, 2), t })}${path('M40 132H160Q158 184 118 186H82Q42 184 40 132Z', '#FF9E80')}${plain('M52 146Q60 170 80 176', 'none', `stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"`)}${path('M44 132Q50 110 72 116Q82 102 100 110Q120 102 130 116Q150 110 156 132Z', '#FFFDF6')}${path('M34 132H166', 'none', 7)}${arm(38, 158, 48, 150)}${at(148, 122 + 5 * wave(t, 2), `<path d="M-6 -44L8 26M6 -46L14 26" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M-6 -44L8 26M6 -46L14 26" stroke="#C98A5B" stroke-width="4" stroke-linecap="round"/>`, { turn: 22 })}${arm(164, 160, 160, 142 + 5 * wave(t, 2))}`),
  bye: (t) => sticker(`${body()}${head({ eyes: 'happy', mouth: 'smile', turn: -5, ear: 3 + 3 * wave(t), t })}${arm(74, 142, 66, 158)}${arm(126, 138, 158 + 10 * wave(t, 2), 100, -0.15)}${text(182, 82, 'M-6 -10Q4 -2 2 10', 5, '#A99AA3')}${text(142, 76, 'M6 -10Q-4 -2 -2 8', 5, '#A99AA3')}`),
  peek: (t) => { const y = 12 * (0.5 + 0.5 * wave(t)); return sticker(`${head({ y: 104 + y, eyes: 'side', mouth: 'cat', ear: 6, t })}${path('M8 134H192V186Q192 190 188 190H12Q8 190 8 186Z', '#BFE3CF')}${path('M8 134H192', 'none', 7)}${plain('M26 152H60M80 170H120M140 152H174', 'none', 'stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"')}${arm(58, 132, 58, 140)}${arm(142, 132, 142, 140)}`) },
  proud: (t) => sticker(`${body({ sx: 1.04 })}${head({ eyes: 'sleep', mouth: 'smirk', turn: -7 + 2 * wave(t), y: 80, ear: 8 + 3 * wave(t), t })}${arm(74, 134, 78, 158, 0.75)}${arm(126, 134, 122, 158, -0.75)}${star(32, 44, 10 + 2 * wave(t), 20 * wave(t))}${star(170, 40, 8 + 2 * wave(t, 1, 0.5), -20 * wave(t))}${star(178, 72, 5 + wave(t, 1, 0.3), 0)}`),
  please: (t) => sticker(`${body()}${head({ eyes: 'wet', mouth: 'cat', red: 1, y: 82, turn: 2 * wave(t), ear: 4 + 3 * wave(t), t })}${arm(70, 142, 96, 138 + 3 * wave(t, 2), -0.2)}${arm(130, 142, 104, 138 + 3 * wave(t, 2), 0.2)}${star(30, 50, 7, 30 * wave(t))}${star(174, 60, 7, -30 * wave(t))}${star(162, 28, 5)}`),
  thanks: (t) => { const k = 0.5 - 0.5 * Math.cos(t * TAU); return sticker(`${body()}${head({ eyes: 'happy', mouth: 'smile', red: 1, y: 84 + 12 * k, turn: 0, ear: -2 + 10 * k, t })}${arm(74, 140, 90, 152, -0.2)}${arm(126, 140, 110, 152, 0.2)}${flower(32, 52, 0.95, 20 * wave(t))}${flower(168, 48, 0.8, -20 * wave(t))}`) },
  party: (t) => sticker(`${body({ y: 154 - 3 * Math.abs(wave(t)), sy: 0.94 })}${head({ y: 104 - 3 * Math.abs(wave(t)), s: 0.92, eyes: 'happy', mouth: 'open', ear: 8 + 10 * Math.abs(wave(t)), t, over: `${path('M-20 -44L2 -86L24 -44Q2 -36 -20 -44Z', '#8FC7F4')}${plain('M-10 -58L16 -54M-4 -70L10 -67', 'none', 'stroke="#fff" stroke-width="5" stroke-linecap="round"')}<circle cx="2" cy="-86" r="7" fill="${STAR}" ${st(4)}/>` })}${arm(76, 146, 46, 130, 0.15)}${arm(124, 146, 154, 130, -0.15)}${[[24, 30, '#FF9DAE'], [58, 18, STAR], [150, 20, '#A6DDB8'], [178, 44, '#FF9DAE'], [16, 84, '#8FC7F4'], [186, 92, STAR]].map(([x, y, c], i) => at(x, y + 8 * loop(t, i / 6), `<rect x="-5" y="-3.500" width="10" height="7" rx="1.500" fill="${c}"/>`, { turn: 60 * i + 60 * t * 6 })).join('')}`),
  come: (t) => { const s = wave(t, 2); return sticker(`${at(100, 100, `${path(`M-14 ${n1(66)}Q${n1(-34 - 6 * s)} ${n1(84 - 6 * s)} ${n1(-22 - 6 * s)} ${n1(90 - 8 * s)}Q-8 92 -4 74Z`, FUR)}${path(`M14 66Q${n1(34 - 6 * s)} ${n1(82 + 4 * s)} ${n1(24 - 6 * s)} ${n1(88 + 4 * s)}Q8 92 4 74Z`, FUR)}`)}${body({ feet: false, y: 144 + 2 * s })}${head({ eyes: 'happy', mouth: 'open', turn: 6, y: 82 + 2 * s, ear: 24 + 6 * s, t })}${arm(76, 136, 50 + 4 * s, 140 - 12 * s, 0.2)}${arm(124, 136, 152 + 4 * s, 128 + 12 * s, -0.2)}${text(22, 112, 'M12 -14H-6M8 0H-12M12 14H-4', 5, '#A99AA3')}`) },
}
function pom(c) {
  return `${Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; return `<circle cx="${n1(13 * Math.cos(a))}" cy="${n1(13 * Math.sin(a))}" r="8" fill="${c}" ${st(4)}/>` }).join('')}<circle r="14" fill="${c}"/>`
}
function flower(x, y, s, turn) {
  return at(x, y, `${Array.from({ length: 5 }, (_, i) => `<ellipse cx="0" cy="-11" rx="8" ry="10" fill="#FFB3C4" stroke="${INK}" stroke-width="4" transform="rotate(${i * 72})"/>`).join('')}<circle r="6.500" fill="${STAR}" ${st(4)}/>`, { s, turn })
}
