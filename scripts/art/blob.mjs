// 剪紙色塊：莫蘭迪色的紙剪成形狀，一層一層貼起來。沒有描邊，靠顏色和紙的影子分出前後。
import { save, svg } from './lib.mjs'

const C = { clay: '#C4674A', ochre: '#E0A63C', sage: '#9DB096', pine: '#41605A', blue: '#86A3B5', navy: '#33475B', blush: '#EBC4B2', cream: '#FCF5E9', wine: '#85504B' }
const DEFS = '<filter id="p" x="-10%" y="-10%" width="120%" height="124%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.8" xChannelSelector="R" yChannelSelector="G"/><feDropShadow dx=".3" dy="1.3" stdDeviation=".9" flood-color="#2A2420" flood-opacity=".3"/></filter>'
/** 一張紙。turn：歪一點才像手貼的。 */
const cut = (d, c, turn = 0) => `<path d="${d}" fill="${C[c]}" filter="url(#p)"${turn ? ` transform="rotate(${turn} 50 50)"` : ''}/>`
const circle = (x, y, r, c) => cut(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`, c)
const box = (x, y, w, h, c, r = 3, turn = 0) => cut(`M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`, c, turn)
/** 最底下那張紙，五種剪法。 */
const base = {
  disc: (c) => circle(50, 51, 43, c),
  arch: (c) => cut('M10 92V48C10 22 28 7 50 7S90 22 90 48V92Z', c),
  tile: (c, turn = -4) => box(10, 11, 80, 80, c, 9, turn),
  leaf: (c) => cut('M8 92V44C8 22 26 8 50 8H92V54C92 78 74 92 50 92Z', c),
  half: (c) => cut('M6 64C6 34 24 9 50 9S94 34 94 64C94 82 80 92 50 92S6 82 6 64Z', c),
}
const gear = (x, y, r, teeth = 8) => { const p = []; for (let i = 0; i < teeth * 4; i++) { const a = ((i - 0.5) / (teeth * 4)) * Math.PI * 2; const k = i % 4 < 2 ? r : r * 0.76; p.push(`${x + k * Math.cos(a)} ${y + k * Math.sin(a)}`) } return `M${p.join('L')}Z` }
const star = (x, y, r, n = 5, k = 0.44) => `M${Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; const q = i % 2 ? r * k : r; return `${x + q * Math.cos(a)} ${y + q * Math.sin(a)}` }).join('L')}Z`
const HEART = (x, y, s) => `M${x} ${y + 9 * s}C${x - 13 * s} ${y} ${x - 10 * s} ${y - 10 * s} ${x - 4.5 * s} ${y - 8 * s}C${x - 1.5 * s} ${y - 7 * s} ${x} ${y - 4 * s} ${x} ${y - 3 * s}C${x} ${y - 4 * s} ${x + 1.5 * s} ${y - 7 * s} ${x + 4.5 * s} ${y - 8 * s}C${x + 10 * s} ${y - 10 * s} ${x + 13 * s} ${y} ${x} ${y + 9 * s}Z`

const icons = {
  chat: [base.disc('ochre'), cut('M20 24H66Q74 24 74 32V50Q74 58 66 58H40L26 70V58H20Q12 58 12 50V32Q12 24 20 24Z', 'cream', -3), cut('M46 46H80Q88 46 88 54V68Q88 76 80 76H78V87L66 76H46Q38 76 38 68V54Q38 46 46 46Z', 'navy', 3), ...[51, 63, 75].map((x) => circle(x, 62, 3.4, 'cream'))],
  sms: [base.tile('sage'), box(18, 29, 64, 46, 'cream', 3, -3), cut('M17 32L50 60L82 28Z', 'clay', -1), circle(72, 70, 9, 'ochre')],
  character: [base.arch('clay'), box(20, 26, 38, 56, 'blush', 4, -12), box(36, 22, 42, 60, 'cream', 4, 6), circle(55, 42, 9, 'navy'), cut('M39 68C40 56 47 53 54 54S68 59 69 70Z', 'navy', 2)],
  persona: [base.disc('blue'), cut('M40 4H60L55 34H45Z', 'clay'), box(24, 30, 52, 54, 'cream', 6), circle(50, 48, 9.5, 'pine'), cut('M34 73C35 61 42 59 50 59S65 61 66 73Z', 'pine'), box(42, 32, 16, 4.6, 'clay', 2)],
  worldbook: [base.leaf('pine'), circle(66, 32, 17, 'ochre'), cut('M50 46C40 36 26 35 14 39V78C27 74 40 76 50 84Z', 'cream'), cut('M50 46C60 36 74 35 86 39V78C73 74 60 76 50 84Z', 'blush'), cut('M50 46L54 44V82L50 84Z', 'clay')],
  prompts: [base.disc('navy'), cut('M50 15C68 15 78 28 76 43C74 54 64 58 63 68H37C36 58 26 54 24 43C22 28 32 15 50 15Z', 'ochre'), box(36, 69, 28, 6.5, 'cream', 2), box(39, 78, 22, 6.5, 'cream', 2), cut('M44 66L42 46L50 52L58 46L56 66Z', 'clay')],
  space: [base.tile('navy', 3), circle(48, 52, 23, 'clay'), cut('M8 66C22 74 70 54 92 30C94 40 60 72 30 77C16 79 8 74 8 66Z', 'cream'), cut('M25 50A23 23 0 0 1 71 50C60 58 40 65 26 60Z', 'clay'), cut(star(76, 74, 9, 4, 0.34), 'ochre'), cut(star(26, 24, 7, 4, 0.34), 'blush')],
  letters: [base.arch('blush'), box(27, 20, 46, 66, 'cream', 2, -5), cut('M27 22L52 50L72 17Z', 'blue', 0), circle(51, 51, 9, 'clay'), cut(HEART(51, 51, 0.5), 'cream')],
  wallet: [base.tile('pine', -3), circle(60, 30, 15, 'ochre'), circle(60, 30, 8, 'cream'), box(15, 36, 68, 44, 'wine', 6), cut('M15 40Q15 36 20 36H78Q83 36 83 40V46H15Z', 'clay'), box(62, 52, 26, 15, 'ochre', 6), circle(71, 59.5, 3.4, 'cream')],
  diary: [base.leaf('ochre'), box(24, 16, 54, 68, 'navy', 4, 4), box(24, 16, 12, 68, 'clay', 2, 4), box(44, 30, 26, 18, 'cream', 2, 4), cut('M62 76H72V96L67 91L62 96Z', 'clay')],
  notes: [base.tile('blue', 4), cut('M22 16H64L80 32V86H22Z', 'cream', -4), cut('M64 16V32H80Z', 'sage', -4), ...[44, 54, 64].map((y, i) => box(31, y, [34, 26, 18][i], 4.4, 'blue', 2, -4)), cut('M88 34L96 42L62 78L50 82L54 70Z', 'clay'), cut('M54 70L62 78L50 82Z', 'navy')],
  games: [base.disc('sage'), box(18, 34, 42, 42, 'cream', 8, -10), ...[[30, 48], [47, 45], [39, 55], [33, 66], [50, 63]].map(([x, y]) => circle(x, y, 3.8, 'navy')), circle(70, 35, 10, 'clay'), cut('M66 43H74L82 76H58Z', 'clay'), box(54, 74, 32, 8, 'clay', 3)],
  music: [base.half('clay'), circle(44, 54, 29, 'navy'), circle(44, 54, 11, 'ochre'), circle(44, 54, 3, 'cream'), cut('M70 14L86 20V31L77 28V62C77 70 70 74 63 72S55 62 62 57C65 55 68 55 70 56Z', 'cream')],
  weather: [base.disc('blue'), circle(62, 36, 19, 'ochre'), cut('M26 72C12 72 10 54 24 51C25 36 46 32 53 46C64 40 76 48 74 58C84 60 82 72 74 72Z', 'cream'), ...[30, 47, 64].map((x) => cut(`M${x} 76Q${x + 5} 83 ${x} 88Q${x - 5} 83 ${x} 76Z`, 'navy'))],
  calendar: [base.tile('blush', -5), box(19, 22, 62, 62, 'cream', 5), cut('M19 27Q19 22 24 22H76Q81 22 81 27V40H19Z', 'clay'), box(33, 14, 6, 15, 'navy', 3), box(61, 14, 6, 15, 'navy', 3), ...[[32, 51], [50, 51], [68, 51], [32, 65]].map(([x, y]) => circle(x, y, 4, 'sage')), circle(59, 67, 9.5, 'ochre')],
  pomodoro: [base.half('pine'), cut('M29 24H71C71 42 58 46 54 51C58 56 71 60 71 78H29C29 60 42 56 46 51C42 46 29 42 29 24Z', 'cream'), cut('M36 35H64C60 43 53 45 50 50C47 45 40 43 36 35Z', 'ochre'), cut('M33 76C35 66 44 64 50 60C56 64 65 66 67 76Z', 'ochre'), box(23, 17, 54, 9, 'clay', 3), box(23, 76, 54, 9, 'clay', 3)],
  'photo-wall': [base.tile('pine', 5), box(16, 20, 46, 54, 'blush', 2, -9), box(32, 24, 50, 60, 'cream', 2, 5), cut('M38 31H76V66H38Z', 'blue', 5), cut('M38 66L50 46L60 58L66 52L76 66Z', 'pine', 5), circle(66, 40, 5, 'ochre')],
  'his-phone': [base.arch('ochre'), box(29, 14, 42, 76, 'navy', 8, 4), box(34, 23, 32, 54, 'blush', 3, 4), cut(HEART(50, 51, 1.25), 'clay', 4), box(44, 81, 12, 3.6, 'cream', 1.8, 4)],
  store: [base.leaf('blue'), cut('M34 42V32C34 14 66 14 66 32V42H59V33C59 23 41 23 41 33V42Z', 'wine'), cut('M21 36H79L84 88H16Z', 'clay'), cut('M21 36H79L80 48H20Z', 'ochre'), circle(50, 68, 9, 'cream')],
  settings: [base.disc('wine'), cut(gear(50, 51, 33), 'cream'), circle(50, 51, 16, 'ochre'), circle(50, 51, 7, 'wine')],
  beautify: [base.half('sage'), box(20, 34, 20, 52, 'blue', 3, -26), box(32, 28, 20, 56, 'cream', 3, -8), box(46, 28, 20, 56, 'clay', 3, 12), cut('M86 8L94 15L69 50L61 44Z', 'navy'), cut('M61 44L69 50C66 62 58 64 50 62C55 59 55 48 61 44Z', 'ochre')],
  help: [base.tile('clay', 4), cut('M28 40C27 22 40 15 52 15C67 15 76 25 75 38C74 51 59 53 59 66H44C43 49 59 47 60 37C60 27 43 27 43 40Z', 'cream', -2), circle(51, 79, 8.5, 'ochre')],
  plant: [base.arch('blue'), cut('M50 62C48 40 30 34 20 36C22 52 34 60 50 62Z', 'pine'), cut('M50 60C50 34 64 20 78 20C80 40 68 56 50 60Z', 'sage'), cut('M30 60H70L64 90H36Z', 'clay')],
  moon: [base.disc('navy'), cut('M64 18C44 20 32 34 34 52S54 82 74 76C60 92 24 84 22 52C20 28 44 10 64 18Z', 'ochre'), cut(star(68, 44, 9, 4, 0.34), 'cream')],
  cup: [base.tile('blush', 3), cut('M24 42H68V62C68 76 60 84 46 84S24 76 24 62Z', 'pine'), cut('M68 48H76C88 48 88 70 74 70H66V63H74C79 63 79 55 75 55H68Z', 'pine'), cut('M40 34C34 28 46 24 40 15C50 20 42 28 48 34Z', 'cream'), cut('M54 34C48 28 60 24 54 15C64 20 56 28 62 34Z', 'cream')],
}
save('blob', Object.fromEntries(Object.entries(icons).map(([name, parts]) => [name, svg(DEFS + parts.join(''))])))
save('blob-decor', {
  // 時鐘旁邊的：拱窗前一瓶剪紙的枝葉。
  mascot: svg(`${DEFS}${cut('M16 104V50C16 24 34 8 58 8S100 24 100 50V104Z', 'blush')}${circle(78, 36, 15, 'ochre')}${cut('M56 70C50 46 34 36 22 38C24 56 38 68 56 72Z', 'pine')}${cut('M57 68C56 40 66 20 84 14C88 38 76 60 60 70Z', 'sage')}${cut('M55 66C44 54 44 34 52 20C62 34 64 52 58 68Z', 'navy')}${cut('M40 68H74L70 104H44Z', 'clay')}${cut('M42 80H72.600L71.800 87H42.800Z', 'cream')}`, 112, 108),
  sprig: svg(`${DEFS}${[[24, 52, -52, 'sage'], [38, 50, 48, 'pine'], [25, 36, -46, 'pine'], [40, 33, 44, 'sage'], [33, 18, 0, 'sage']].map(([x, y, a, c]) => `<path d="M${x} ${y + 13}C${x - 11} ${y + 4} ${x - 8} ${y - 10} ${x} ${y - 14}C${x + 8} ${y - 10} ${x + 11} ${y + 4} ${x} ${y + 13}Z" fill="${C[c]}" transform="rotate(${a} ${x} ${y + 13})" filter="url(#p)"/>`).join('')}<path d="M32 74L33 24" stroke="${C.pine}" stroke-width="2.400"/>`, 64, 78),
})
