// 琺瑯別針：金線圍邊，裡面填琺瑯，配珍珠。每一枚都是一件首飾或妝台上的東西。
import { save, svg } from './lib.mjs'

const E = { rose: ['#E3AAA4', '#C67F7C'], wine: ['#A65A68', '#7C3546'], sage: ['#B4C7AE', '#86A087'], ivory: ['#FFFBF2', '#F1E2CC'], blue: ['#B5CBDA', '#7F9DB6'], gold: ['#F6E3B4', '#DDB96E'], teal: ['#8FB3B0', '#55807F'] }
const GOLD = '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#F0D796"/><stop offset=".45" stop-color="#B98B41"/><stop offset=".7" stop-color="#E8CB85"/><stop offset="1" stop-color="#A67A35"/></linearGradient>'
const PEARL = '<radialGradient id="o" cx=".35" cy=".3" r=".8"><stop stop-color="#FFF"/><stop offset=".55" stop-color="#F3E7DC"/><stop offset="1" stop-color="#BFA896"/></radialGradient>'
const GLOSS = '<linearGradient id="l" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#FFF" stop-opacity=".6"/><stop offset=".45" stop-color="#FFF" stop-opacity="0"/></linearGradient>'
const tone = (c) => `<linearGradient id="${c}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${E[c][0]}"/><stop offset="1" stop-color="${E[c][1]}"/></linearGradient>`
/** 一片琺瑯。 */
const en = (d, c, w = 2.6) => `<path d="${d}" fill="url(#${c})" stroke="url(#g)" stroke-width="${w}"/><path d="${d}" fill="url(#l)"/>`
/** 只有金線。 */
const wire = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="url(#g)" stroke-width="${w}"/>`
const pearl = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#o)" stroke="#B3925F" stroke-width=".5"/>`
const pearls = (pts, r) => pts.map(([x, y]) => pearl(x, y, r)).join('')
const arc = (x, y, a, b, from, to, n) => Array.from({ length: n }, (_, i) => { const t = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180; return [x + a * Math.cos(t), y + b * Math.sin(t)] })
const el = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0Z`
const rect = (x, y, w, h, k = 4) => `M${x + k} ${y}h${w - 2 * k}q${k} 0 ${k} ${k}v${h - 2 * k}q0 ${k} ${-k} ${k}h${-(w - 2 * k)}q${-k} 0 ${-k} ${-k}v${-(h - 2 * k)}q0 ${-k} ${k} ${-k}Z`
const heart = (x, y, s) => `M${x} ${y + 9 * s}C${x - 13 * s} ${y} ${x - 10 * s} ${y - 9 * s} ${x - 5 * s} ${y - 8 * s}C${x - 2 * s} ${y - 7 * s} ${x} ${y - 4 * s} ${x} ${y - 3.5 * s}C${x} ${y - 4 * s} ${x + 2 * s} ${y - 7 * s} ${x + 5 * s} ${y - 8 * s}C${x + 10 * s} ${y - 9 * s} ${x + 13 * s} ${y} ${x} ${y + 9 * s}Z`
const star = (x, y, r, k = 0.42, n = 5) => `M${Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; const q = i % 2 ? r * k : r; return `${x + q * Math.cos(a)} ${y + q * Math.sin(a)}` }).join('L')}Z`
const bow = (x, y, s, c = 'rose') => `${en(`M${x} ${y}C${x - 8 * s} ${y - 10 * s} ${x - 18 * s} ${y - 9 * s} ${x - 17 * s} ${y}S${x - 8 * s} ${y + 8 * s} ${x} ${y}Z`, c, 2)}${en(`M${x} ${y}C${x + 8 * s} ${y - 10 * s} ${x + 18 * s} ${y - 9 * s} ${x + 17 * s} ${y}S${x + 8 * s} ${y + 8 * s} ${x} ${y}Z`, c, 2)}`

const icons = {
  chat: [en('M46 42H82Q90 42 90 50V68Q90 76 82 76H80L78 88L64 76H50Q42 76 42 68V46Z', 'ivory'), en('M18 14H62Q72 14 72 24V46Q72 56 62 56H42L26 70L28 56H18Q8 56 8 46V24Q8 14 18 14Z', 'rose'), pearls([[26, 35], [40, 35], [54, 35]], 4.4)],
  sms: [en(rect(8, 22, 84, 58, 5), 'ivory'), wire('M10 78L40 50M90 78L60 50', 1.8), en('M9 25Q50 8 91 25L56 54Q50 58 44 54Z', 'blue'), pearl(50, 55, 7)],
  character: [en('M14 76L8 30L30 50L50 16L70 50L92 30L86 76Z', 'gold'), en(rect(13, 74, 74, 13, 5), 'wine'), en(heart(50, 58, 0.95), 'rose', 1.8), pearls([[8, 27], [50, 13], [92, 27]], 5), pearls([[24, 80.500], [37, 80.500], [50, 80.500], [63, 80.500], [76, 80.500]], 2.8)],
  persona: [en('M44 62H56L54 92Q50 98 46 92Z', 'rose'), en(el(50, 36, 29, 31), 'gold'), en(el(50, 36, 21, 23), 'blue', 1.8), `<path d="M38 42L54 22M42 50L64 24" stroke="#FFF" stroke-opacity=".75" stroke-width="3" fill="none"/>`, pearls(arc(50, 36, 29, 31, 150, 390, 11), 2.6), pearl(50, 72, 4)],
  worldbook: [en('M20 12H74Q82 12 82 20V80H28Q18 80 18 88V16Q18 12 20 12Z', 'wine'), en('M82 80H28Q18 80 18 86Q18 92 28 92H82Q78 86 82 80Z', 'ivory', 2), en(el(52, 45, 17, 21), 'sage', 2), wire('M52 30V60M52 40C46 38 44 34 44 32M52 46C58 44 60 40 60 38M52 54C46 52 43 48 43 46', 1.8), wire('M26 20H36M26 20V30M74 20H66M74 20V30M74 72H66M74 72V62', 2)],
  prompts: [en('M47.500 50H52.500V80H47.500Z', 'gold', 1.6), en('M34 90Q34 78 50 78T66 90Z', 'gold'), en('M34 12H66L86 50H14Z', 'rose'), wire('M44 12L36 50M56 12L64 50', 1.6), pearls(Array.from({ length: 9 }, (_, i) => [17 + i * 8.25, 54]), 3), pearl(50, 66, 4)],
  space: [en('M58 8C34 10 16 28 18 54S42 92 68 86C48 78 38 64 38 46S46 14 58 8Z', 'gold'), wire('M60 12V34M76 18V50M68 48V60', 1.4), en(star(60, 42, 9), 'ivory', 1.8), en(star(77, 58, 11), 'blue', 1.8), pearl(68, 64, 4), pearls([[26, 42], [25, 54], [29, 66]], 2.6)],
  letters: [en(rect(22, 8, 56, 70, 3), 'ivory'), wire('M32 22H68M32 31H68M32 40H56', 1.6), en('M14 46L50 68L86 46V86Q86 92 80 92H20Q14 92 14 86Z', 'rose'), en(el(50, 70, 11), 'wine', 2), wire('M50 64V76M44 70H56', 1.8)],
  wallet: [en('M20 40C6 56 8 84 24 90H76C92 84 94 56 80 40Z', 'sage'), en('M18 42Q20 22 50 22T82 42Q50 34 18 42Z', 'gold'), pearl(44, 18, 5.6), pearl(56, 18, 5.6), en(heart(50, 66, 1.05), 'ivory', 1.8), pearls(arc(50, 66, 30, 17, 20, 160, 9), 2.2)],
  diary: [wire('M32 42V28C32 8 68 8 68 28V42', 5), en(heart(50, 62, 3.3), 'rose'), en(el(50, 56, 7), 'gold', 1.8), en('M47 58H53L55 72H45Z', 'gold', 1.8), pearls([[28, 48], [72, 48]], 3)],
  notes: [en(rect(10, 14, 52, 72, 4), 'ivory'), wire('M20 28H52M20 39H52M20 50H42', 1.6), en('M88 12L96 34L66 78L52 90L54 72Z', 'teal'), wire('M52 90L72 52', 1.8), pearl(74, 48, 4)],
  games: [`<g transform="rotate(-13 50 60)">${en(rect(16, 16, 44, 64, 6), 'ivory')}${en(heart(38, 48, 1.1), 'rose', 1.8)}</g>`, `<g transform="rotate(12 50 60)">${en(rect(40, 18, 44, 64, 6), 'wine')}${en('M62 34C50 46 48 52 52 57C56 61 61 58 61 55L58 66H66L63 55C63 58 68 61 72 57C76 52 74 46 62 34Z', 'gold', 1.6)}</g>`],
  music: [en('M20 90C14 62 20 26 34 12C44 30 62 34 84 22C80 42 62 46 48 42C38 54 36 72 40 90Z', 'gold'), wire('M44 44V82M52 44V76M60 43V70M68 40V62M76 35V54', 1.6), wire('M82 24L82 48Q66 66 38 90', 3.4), en(rect(12, 86, 38, 8, 4), 'rose', 2), pearl(34, 13, 5)],
  weather: [en('M6 52C8 26 28 12 50 12S92 26 94 52C86 45 74 45 66 52C58 45 42 45 34 52C26 45 14 45 6 52Z', 'blue'), wire('M50 12C40 24 34 38 34 52M50 12C60 24 66 38 66 52', 1.8), wire('M50 48V80C50 92 64 92 64 81', 3.4), pearl(50, 9, 4.4), pearls([[6, 56], [34, 56], [66, 56], [94, 56]], 3)],
  calendar: [en('M14 92V44C14 22 30 8 50 8S86 22 86 44V92Z', 'ivory'), en('M14 46C14 22 30 8 50 8S86 22 86 46Z', 'sage'), pearls([30, 50, 70].flatMap((x) => [[x, 58], [x, 70]]), 3.4), en(heart(30, 83, 0.62), 'rose', 1.4), pearls([[50, 82], [70, 82]], 3.4), wire('M36 34Q50 20 64 34', 2), pearl(50, 30, 5)],
  pomodoro: [wire('M34 24C34 6 66 6 66 24', 3.4), en(rect(18, 22, 64, 62, 5), 'wine'), en(el(50, 52, 22), 'ivory', 2), wire('M50 52V38M50 52L60 58', 2.4), pearls([[50, 34], [68, 52], [50, 70], [32, 52]], 2), en(rect(12, 82, 76, 9, 4), 'gold', 2), pearls([[22, 94], [78, 94]], 3)],
  'photo-wall': [en(el(50, 56, 36, 38), 'gold'), en(el(50, 56, 27, 29), 'blue', 2), en('M24 62Q36 48 48 60T76 60C74 76 64 85 50 85S26 76 24 62Z', 'sage', 1.6), pearl(62, 44, 5), bow(50, 15, 1.15, 'rose'), pearl(50, 15, 4)],
  'his-phone': [en(rect(22, 6, 50, 88, 11), 'gold'), en(rect(28, 15, 38, 66, 5), 'ivory', 1.6), en(heart(47, 48, 1.3), 'rose', 1.8), pearl(47, 87.500, 3), pearls([[75, 14], [82, 20], [87, 28], [89, 37], [88, 46], [84, 54]], 3.2), en(star(81, 64, 8), 'blue', 1.6)],
  store: [en('M16 44H84V82C84 94 16 94 16 82Z', 'ivory'), en('M28 44H40V90L28 88ZM60 44H72V88L60 90Z', 'rose', 1.6), en(el(50, 42, 40, 12), 'rose'), en('M10 42V50C14 64 86 64 90 50V42C86 56 14 56 10 42Z', 'rose', 2), bow(50, 32, 1.35, 'wine'), pearl(50, 32, 4.4)],
  settings: [Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45} 50 50)">${en('M50 50C40 34 40 14 50 7C60 14 60 34 50 50Z', i % 2 ? 'sage' : 'teal', 2)}</g>`).join(''), en(el(50, 50, 15), 'gold', 2), pearl(50, 50, 8)],
  beautify: [en('M34 36H62Q82 48 82 68Q82 92 48 92T14 68Q14 48 34 36Z', 'blue'), en('M17 70Q48 80 79 70Q78 90 48 90T17 70Z', 'rose', 1.4), en(rect(38, 22, 20, 14, 3), 'gold', 2), wire('M58 28Q72 26 76 20', 2.4), en(el(83, 17, 9, 8), 'wine', 2), pearl(48, 16, 6), en(el(48, 60, 9, 11), 'ivory', 1.6)],
  help: [en('M12 70C12 42 28 30 50 30S88 42 88 70Z', 'gold'), en(rect(8, 70, 84, 12, 6), 'wine'), pearl(50, 25, 6.4), wire('M50 6V14M28 12L32 19M72 12L68 19', 2.6), pearls(arc(50, 70, 30, 28, 205, 335, 7), 2.4)],
  bow: [en('M44 54C36 70 28 82 18 90L34 88L42 96C50 82 52 68 52 56Z', 'rose'), en('M56 54C64 70 72 82 82 90L66 88L58 96C50 82 48 68 48 56Z', 'rose'), en('M50 46C34 22 8 18 8 42S34 66 50 46Z', 'rose'), en('M50 46C66 22 92 18 92 42S66 66 50 46Z', 'rose'), pearl(50, 47, 9)],
  rose: [wire('M50 60V94', 3), en('M50 86C38 86 30 78 28 68C40 68 48 74 50 86ZM50 78C60 78 70 70 72 60C60 60 52 66 50 78Z', 'sage', 2), en('M22 34C22 16 40 8 50 14C60 8 78 16 78 34S64 62 50 62S22 52 22 34Z', 'rose'), wire('M34 34C36 24 48 20 56 26C64 34 56 44 48 40C42 36 46 30 50 32M28 42C38 56 62 56 72 40', 2)],
  swan: [en('M30 20C44 10 52 26 42 40C36 52 40 58 50 56C62 42 82 42 92 52C90 76 70 86 46 84C24 82 20 62 30 46C36 36 38 30 32 30L18 32Z', 'ivory'), wire('M56 66C66 72 78 68 84 58', 2), wire('M8 90Q20 84 32 90T56 90T80 90T94 88', 2.4), pearl(20, 30, 2.6)],
  teacup: [en('M20 36H72C72 64 62 76 46 76S20 64 20 36Z', 'ivory'), wire('M72 42C90 38 92 62 66 62', 3.4), en(el(46, 82, 36, 7), 'sage', 2.2), en(heart(46, 56, 0.9), 'rose', 1.6), pearls([[22, 36], [34, 36], [46, 36], [58, 36], [70, 36]], 2.6), wire('M38 26C32 20 44 16 38 8M54 26C48 20 60 16 54 8', 2)],
  cake: [en('M18 50H82V80Q82 88 74 88H26Q18 88 18 80Z', 'ivory'), en('M18 52Q18 34 50 34T82 52C78 62 70 62 66 54C62 64 54 64 50 54C46 64 38 64 34 54C30 62 22 62 18 52Z', 'rose'), pearl(50, 28, 7), wire('M50 22C52 14 58 10 64 10', 2), pearls([26, 38, 50, 62, 74].map((x) => [x, 78]), 3)],
  shoes: [en('M8 60C18 56 22 46 26 34C38 38 40 54 56 62C70 68 90 66 92 78C92 84 86 86 78 86H30C20 86 10 76 8 60Z', 'rose'), wire('M9 62L12 92', 4), wire('M26 34C34 46 42 52 52 52', 2), bow(70, 62, 0.85, 'wine'), pearl(70, 62, 3.4)],
}
save('dainty', Object.fromEntries(Object.entries(icons).map(([name, parts]) => {
  const body = parts.flat(9).join('')
  const defs = [GOLD, GLOSS, body.includes('#o)') ? PEARL : '', ...Object.keys(E).filter((c) => body.includes(`#${c})`)).map(tone)].join('')
  return [name, svg(`<defs>${defs}</defs><g stroke-linecap="round" stroke-linejoin="round">${body}</g>`)]
})))
const jewel = (parts, w, h) => { const body = parts.flat(9).join(''); return svg(`<defs>${GOLD}${GLOSS}${PEARL}${Object.keys(E).filter((c) => body.includes(`#${c})`)).map(tone).join('')}</defs><g stroke-linecap="round" stroke-linejoin="round">${body}</g>`, w, h) }
const leaf = (x, y, a, c = 'sage', s = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${en('M0 0C-8 -6 -7 -17 0 -22C7 -17 8 -6 0 0Z', c, 1.8)}</g>`
const bloom = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${en('M0 -11C6 -17 16 -13 15 -4C20 4 12 13 4 11C-2 17 -13 13 -12 5C-19 0 -15 -12 -7 -11Q-4 -15 0 -11Z', 'rose', 2)}${wire('M-5 -3C-3 -9 6 -8 6 -1C5 5 -3 5 -3 1M-10 1C-6 9 6 11 10 3', 1.7)}</g>`
save('dainty-decor', {
  // 時鐘旁邊的：珍珠框裡一朵玫瑰。
  mascot: jewel([en(el(56, 56, 40, 44), 'gold'), en(el(56, 56, 31, 35), 'ivory', 2), wire('M56 84Q54 70 56 58', 2.4), leaf(56, 78, -56), leaf(56, 72, 54), bloom(56, 48, 1.15), pearls(arc(56, 56, 40, 44, 0, 342, 20), 3), bow(56, 12, 1.1, 'wine'), pearl(56, 12, 4)], 112, 108),
  bow: jewel([en('M31 28C24 38 16 46 8 50L20 50L26 56C33 46 36 38 36 30Z', 'rose', 2), en('M37 28C44 38 52 46 60 50L48 50L42 56C35 46 32 38 32 30Z', 'rose', 2), bow(34, 22, 1.7), pearl(34, 22, 5.5)], 68, 58),
  sprig: jewel([wire('M4 44Q26 40 52 22', 2.2), leaf(16, 42, -30), leaf(26, 38, 120, 'teal'), leaf(34, 33, -24, 'teal'), leaf(42, 28, 128), bloom(56, 19, 0.85)], 74, 54),
  pearls: jewel([wire('M3 4Q40 34 77 4', 1), pearls(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [3 + 74 * t, 4 + 60 * t * (1 - t)] }), 2.4), en(heart(40, 28, 0.9), 'rose', 1.6)], 80, 42),
})
