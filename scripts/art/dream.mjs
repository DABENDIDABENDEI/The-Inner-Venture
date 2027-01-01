// 夢核：半透明的玻璃做的東西，浮在天空和水面的顏色裡。邊緣透光，上面一道反光，底下有一小片折射的亮。不放背景。
import { r, save, svg } from './lib.mjs'

/** 每一種玻璃：上面的顏色、下面的顏色、最深的邊。 */
const G = { sky: ['#D9EEFF', '#6FB2F2', '#3E7FCC'], aqua: ['#D6FAF6', '#5CCBD3', '#2C8E9F'], lemon: ['#FFFBE0', '#FFD978', '#D79A35'], mint: ['#E2FBE8', '#86D9B0', '#3D9C78'], deep: ['#A9C4F7', '#4B6FD0', '#2B4592'], peach: ['#FFF1E3', '#FFBE97', '#D97F55'], ice: ['#FFFFFF', '#CDE6F7', '#7FA9CC'] }
let used
let n
/** 一塊玻璃。o：透明度。 */
function glass(d, c, { o = 0.86, w = 1.6, shine = true } = {}) {
  used.add(c)
  const id = `c${n++}`
  return `<path d="${d}" fill="url(#${c})" fill-opacity="${o}" stroke="${G[c][2]}" stroke-opacity=".55" stroke-width="${w}"/>${shine ? `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="none" stroke="#FFF" stroke-opacity=".85" stroke-width="4.4" transform="translate(1.6 1.9)"/><path d="${d}" fill="none" stroke="#FFF" stroke-opacity=".4" stroke-width="5" transform="translate(-1.6 -2)"/><path d="M-10 -10H110V30Q60 52 -10 44Z" fill="#FFF" fill-opacity=".22"/></g>` : ''}`
}
/** 反光。 */
const glint = (d, w = 3.4, o = 0.95) => `<path d="${d}" fill="none" stroke="#FFF" stroke-opacity="${o}" stroke-width="${w}"/>`
const ink = (d, c, w = 3) => `<path d="${d}" fill="none" stroke="${G[c][2]}" stroke-opacity=".85" stroke-width="${w}"/>`
const el = (x, y, a, b = a) => `M${r(x - a)} ${y}a${a} ${b} 0 1 0 ${r(a * 2)} 0a${a} ${b} 0 1 0 ${r(-a * 2)} 0Z`
const rect = (x, y, w, h, k = 6) => `M${x + k} ${y}h${w - 2 * k}q${k} 0 ${k} ${k}v${h - 2 * k}q0 ${k} ${-k} ${k}h${-(w - 2 * k)}q${-k} 0 ${-k} ${-k}v${-(h - 2 * k)}q0 ${-k} ${k} ${-k}Z`
const heart = (x, y, s) => `M${x} ${y + 9 * s}C${x - 13 * s} ${y} ${x - 10 * s} ${y - 9 * s} ${x - 5 * s} ${y - 8 * s}C${x - 2 * s} ${y - 7 * s} ${x} ${y - 4 * s} ${x} ${y - 3.5 * s}C${x} ${y - 4 * s} ${x + 2 * s} ${y - 7 * s} ${x + 5 * s} ${y - 8 * s}C${x + 10 * s} ${y - 9 * s} ${x + 13 * s} ${y} ${x} ${y + 9 * s}Z`
const spark = (x, y, s) => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="#FFF"/>`
const gear = (x, y, R, teeth, k) => { const q = []; for (let i = 0; i < teeth * 4; i++) { const a = ((i - 0.5) / (teeth * 4)) * Math.PI * 2; const s = i % 4 < 2 ? R : R * k; q.push(`${r(x + s * Math.cos(a))} ${r(y + s * Math.sin(a))}`) } return `M${q.join('L')}Z` }

const icons = {
  chat: () => [glass('M48 42H80Q92 42 92 54V66Q92 78 80 78H78L80 90L64 78H52Q40 78 40 66V54Q40 42 48 42Z', 'aqua'), glass('M24 12H58Q72 12 72 26V40Q72 54 58 54H40L22 68L25 54H22Q8 54 8 40V26Q8 12 24 12Z', 'sky'), glass(el(27, 33, 4.6), 'ice', { shine: false }), glass(el(41, 33, 4.6), 'ice', { shine: false }), glass(el(55, 33, 4.6), 'ice', { shine: false }), glint('M18 24Q22 18 32 18')],
  sms: () => [glass('M10 32L90 14L62 84L44 62Z', 'sky'), glass('M90 14L44 62L38 88L56 72Z', 'deep', { o: 0.7 }), glint('M24 33L70 22'), spark(22, 62, 8), spark(14, 80, 5)],
  character: () => [glass('M18 90C18 66 32 58 50 58S82 66 82 90Q50 98 18 90Z', 'mint'), glass(el(50, 32, 22), 'aqua'), glint('M36 27Q40 17 50 16'), glint('M28 80Q32 70 42 67'), spark(82, 24, 8)],
  persona: () => [glass('M44 64H56L58 88Q50 98 42 88Z', 'deep'), glass(el(50, 38, 32), 'sky'), glass(el(50, 38, 23), 'ice', { o: 0.9 }), glint('M36 44L56 22', 4), glint('M46 50L62 32', 2.6)],
  worldbook: () => [glass('M50 30C38 20 22 18 8 24V78C22 72 38 74 50 84Z', 'sky'), glass('M50 30C62 20 78 18 92 24V78C78 72 62 74 50 84Z', 'aqua'), glass(el(50, 24, 13), 'lemon'), glint('M16 34Q28 30 40 37'), glint('M16 46Q28 42 40 49', 2.4), glint('M62 37Q74 30 84 34', 2.4), spark(74, 54, 9)],
  prompts: () => [glass('M50 8C72 8 84 24 80 44C77 56 66 60 64 72H36C34 60 23 56 20 44C16 24 28 8 50 8Z', 'lemon'), glass(rect(37, 74, 26, 8, 4), 'deep'), glass(rect(41, 84, 18, 7, 3.5), 'deep'), ink('M44 70L40 48L50 56L60 48L56 70', 'lemon', 2.6), glint('M30 36Q32 20 46 16')],
  space: () => [glass(el(50, 50, 27), 'deep'), glass('M6 66C0 54 30 52 54 42S94 16 96 28C98 42 70 58 48 66S12 78 6 66ZM20 62C26 64 44 58 58 52S84 38 82 34C76 32 62 40 50 46S18 58 20 62Z', 'lemon', { o: 0.95 }), glint('M34 38Q40 29 50 28'), spark(82, 74, 9), spark(18, 22, 7)],
  letters: () => [glass('M38 6H62V20C74 26 82 36 82 52V78Q82 94 66 94H34Q18 94 18 78V52C18 36 26 26 38 20Z', 'aqua', { o: 0.72 }), glass(rect(39, 2, 22, 11, 4), 'peach'), `<g transform="rotate(-16 50 62)">${glass(rect(32, 46, 36, 32, 3), 'ice', { o: 1 })}${ink('M33 48L50 62L67 48', 'ice', 2.4)}</g>`, glint('M27 48Q28 36 37 30')],
  wallet: () => [glass(el(66, 32, 20), 'lemon'), glint('M54 28Q58 19 67 18', 3), glass(rect(8, 38, 76, 50, 12), 'deep', { o: 0.8 }), glass(rect(58, 54, 34, 18, 9), 'aqua'), glass(el(69, 63, 4), 'ice', { shine: false }), glint('M18 48H46')],
  diary: () => [glass(rect(18, 8, 64, 84, 9), 'deep'), glass(rect(18, 8, 16, 84, 6), 'sky'), glass('M58 34A11 11 0 1 1 57.900 34ZM54 54H62L66 70H50Z', 'ice', { o: 1, shine: false }), glint('M42 18H70')],
  notes: () => [glass('M22 10H62L80 28V90H22Z', 'ice'), glass('M62 10V28H80Z', 'sky'), ink('M32 42H62M32 54H56M32 66H48', 'ice', 3), glass('M86 38L96 48L66 80L52 86L57 71Z', 'peach'), glint('M84 46L66 65', 2.4)],
  games: () => [glass('M50 6L88 26V70L50 94L12 70V26Z', 'aqua', { o: 0.6 }), glass('M50 6L88 26L50 48L12 26Z', 'ice'), glass('M50 48L88 26V70L50 94Z', 'sky', { o: 0.7 }), ...[[50, 26], [26, 48], [36, 74], [62, 58], [76, 50], [62, 78], [76, 68]].map(([x, y]) => glass(el(x, y, 5, y === 26 ? 3.4 : 5.4), 'deep', { shine: false }))],
  music: () => [glass(el(50, 50, 43), 'sky', { o: 0.7 }), '<path d="M50 50L20 20A43 43 0 0 1 50 7ZM50 50L80 80A43 43 0 0 1 50 93Z" fill="#FFF3B8" fill-opacity=".7"/><path d="M50 50L50 7A43 43 0 0 1 74 14ZM50 50L50 93A43 43 0 0 1 26 86Z" fill="#A9EFD6" fill-opacity=".8"/>', glass(el(50, 50, 15), 'ice'), glass(el(50, 50, 5), 'deep', { shine: false }), glint('M16 38Q22 22 36 15')],
  weather: () => [glass(el(64, 34, 24), 'lemon'), glass('M26 82C6 82 4 58 22 54C22 34 50 28 58 46C72 38 88 50 84 62C98 66 94 82 82 82Z', 'ice', { o: 0.9 }), glint('M30 56Q32 44 44 42'), glint('M54 20Q62 14 72 17', 3)],
  calendar: () => [glass(rect(12, 18, 76, 72, 12), 'ice'), glass('M12 42V30Q12 18 24 18H76Q88 18 88 30V42Z', 'sky'), glass(rect(28, 8, 9, 22, 4.5), 'deep'), glass(rect(63, 8, 9, 22, 4.5), 'deep'), ...[[30, 56], [50, 56], [70, 56], [30, 74]].map(([x, y]) => glass(el(x, y, 5), 'aqua', { shine: false })), glass(el(60, 74, 9), 'lemon')],
  pomodoro: () => [glass('M24 14H76C76 36 60 44 56 50C60 56 76 64 76 86H24C24 64 40 56 44 50C40 44 24 36 24 14Z', 'aqua', { o: 0.66 }), glass('M33 30H67C63 38 54 42 50 48C46 42 37 38 33 30Z', 'lemon', { o: 1, shine: false }), glass('M30 84C31 72 42 68 50 62C58 68 69 72 70 84Z', 'lemon', { o: 1, shine: false }), glass(rect(16, 6, 68, 11, 5), 'deep'), glass(rect(16, 83, 68, 11, 5), 'deep'), glint('M32 22Q33 32 42 39', 2.6)],
  'photo-wall': () => [`<g transform="rotate(-10 44 46)">${glass(rect(10, 14, 58, 62, 7), 'aqua')}</g>`, `<g transform="rotate(6 58 54)">${glass(rect(28, 24, 62, 66, 7), 'ice')}${glass(rect(35, 31, 48, 42, 3), 'sky', { shine: false })}<path d="M35 73L50 52L62 64L70 56L83 73Z" fill="#3D9C78" fill-opacity=".75"/><circle cx="70" cy="43" r="5.500" fill="#FFE08A"/></g>`],
  'his-phone': () => [glass(rect(26, 4, 48, 92, 13), 'deep'), glass(rect(32, 13, 36, 70, 6), 'sky', { o: 0.9 }), glass(heart(50, 47, 1.5), 'ice', { o: 1 }), glint('M38 88H62', 2.6), spark(60, 26, 6)],
  store: () => [glass('M32 40V30C32 6 68 6 68 30V40H59V31C59 17 41 17 41 31V40Z', 'deep'), glass('M16 34H84L90 82Q90 92 80 92H20Q10 92 10 82Z', 'peach'), glint('M24 44L20 72'), spark(60, 64, 12), spark(40, 74, 6)],
  settings: () => [glass(gear(50, 50, 44, 8, 0.77), 'mint'), glass(el(50, 50, 18), 'ice', { o: 1 }), glass(el(50, 50, 8), 'deep', { shine: false }), glint('M26 42Q30 28 42 24')],
  beautify: () => [glass('M48 46C36 14 6 8 8 30C9 46 28 54 46 52Z', 'sky'), glass('M52 46C64 14 94 8 92 30C91 46 72 54 54 52Z', 'aqua'), glass('M46 54C24 54 14 66 20 78C28 90 44 76 48 60Z', 'lemon'), glass('M54 54C76 54 86 66 80 78C72 90 56 76 52 60Z', 'mint'), glass(rect(46.5, 32, 7, 46, 3.5), 'deep'), ink('M49 33Q46 22 38 18M51 33Q54 22 62 18', 'deep', 2)],
  help: () => [glass('M50 6A44 44 0 1 1 49.900 6ZM50 31A19 19 0 1 0 50.100 31Z', 'ice'), '<g fill="#FFBE97" fill-opacity=".85" stroke="#D97F55" stroke-opacity=".5"><path d="M24 15A44 44 0 0 1 76 15L62 35A19 19 0 0 0 38 35ZM76 85A44 44 0 0 1 24 85L38 65A19 19 0 0 0 62 65Z"/></g>', glint('M14 42Q17 30 24 23'), glint('M62 30Q70 20 74 22', 2.6)],
  moon: () => [glass('M62 8C36 10 18 30 20 56S46 96 74 90C54 80 42 66 42 46S50 16 62 8Z', 'lemon'), glint('M30 44Q32 30 42 22'), spark(70, 40, 10), spark(84, 62, 6)],
  shell: () => [glass('M50 90C18 76 2 50 14 32C22 20 30 24 32 20C38 8 62 8 68 20C70 24 78 20 86 32C98 50 82 76 50 90Z', 'peach'), ink('M50 88L20 36M50 88L36 20M50 88V13M50 88L64 20M50 88L80 36', 'peach', 2), glint('M18 44Q20 32 28 30')],
  door: () => [glass('M18 94V36C18 16 32 4 50 4S82 16 82 36V94Z', 'deep'), glass('M28 94V38C28 22 38 14 50 14S72 22 72 38V94Z', 'lemon', { o: 0.95 }), glass('M28 94V38C28 22 38 14 50 14L56 26V98Z', 'sky'), glass(el(49, 60, 3), 'ice', { shine: false }), spark(64, 40, 7)],
}
const tone = (c) => `<linearGradient id="${c}" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="${G[c][0]}"/><stop offset=".62" stop-color="${G[c][1]}"/><stop offset="1" stop-color="${G[c][0]}"/></linearGradient>`
save('dream', Object.fromEntries(Object.entries(icons).map(([name, build]) => {
  used = new Set()
  n = 0
  const body = build().flat(9).join('')
  return [name, svg(`<defs>${[...used].map(tone).join('')}</defs><g stroke-linecap="round" stroke-linejoin="round">${body}</g>`)]
})))
const scene = (build, w, h) => { used = new Set(); n = 0; const body = build().flat(9).join(''); return svg(`<defs>${[...used].map(tone).join('')}</defs><g stroke-linecap="round" stroke-linejoin="round">${body}</g>`, w, h) }
save('dream-decor', {
  // 時鐘旁邊的：浮在水面上、打開的一扇玻璃門，門後是光。
  mascot: scene(() => [glass(el(56, 94, 46, 10), 'aqua', { o: 0.6 }), glass('M26 94V40C26 20 38 8 56 8S86 20 86 40V94Z', 'deep', { o: 0.7 }), glass('M34 94V42C34 26 43 16 56 16S78 26 78 42V94Z', 'lemon', { o: 0.95 }), glass(el(56, 54, 10), 'ice', { o: 1 }), glass('M34 94V42C34 30 40 20 50 17L54 26V100Z', 'sky', { o: 0.78 }), glass(el(49, 62, 2.6), 'ice', { shine: false }), glass('M84 88C76 88 75 79 82 77C83 68 95 67 98 75C105 73 109 82 104 86C103 88 100 88 98 88Z', 'ice'), spark(18, 30, 8), spark(98, 44, 6)], 112, 108),
  moon: scene(() => [glass('M44 4C24 4 10 18 10 36S26 68 46 66C32 60 26 48 27 34S34 10 44 4Z', 'lemon'), '<path d="M58 4V34" stroke="#D79A35" stroke-width="1.400"/>', glass('M58 32Q59.500 42 69 43Q59.500 44 58 54Q56.500 44 47 43Q56.500 42 58 32Z', 'peach')], 72, 72),
  cloud: scene(() => [glass('M22 48C4 48 2 28 18 25C19 9 42 6 48 20C60 13 74 22 71 33C84 35 82 48 70 48Z', 'ice', { o: 0.92 }), glint('M24 27Q26 17 36 16')], 86, 54),
  bubbles: scene(() => [glass(el(28, 42, 20), 'aqua', { o: 0.5 }), glass(el(62, 20, 13), 'sky', { o: 0.5 }), glass(el(68, 52, 8), 'lemon', { o: 0.6 }), glint('M15 38Q18 28 28 26'), glint('M54 18Q56 12 62 11', 2.4)], 82, 66),
  shell: scene(() => [glass('M36 62C14 52 4 34 12 22C18 14 23 17 25 14C29 6 43 6 47 14C49 17 54 14 60 22C68 34 58 52 36 62Z', 'peach'), ink('M36 60L16 26M36 60L27 14M36 60L45 14M36 60L56 26', 'peach', 1.8)], 72, 66),
})
