// 秀氣版：奶油色的圓形花邊墊，細細的線、淡淡的粉，每張都繫一個蝴蝶結。
import { save, svg } from './lib.mjs'

const LINE = '#A8705F'
const [CREAM, BLUSH, ROSE, SAGE, BUTTER, SKY] = ['#FFFDF8', '#F9E0DA', '#EDB4AE', '#D5DEC6', '#FBE9C0', '#D8E4EA']
/** 花邊：一圈小半圓，裡面一圈小洞。 */
const N = 20
const around = (radius, n, off = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + off) / n) * Math.PI * 2; return [50 + radius * Math.cos(a), 50 + radius * Math.sin(a)] })
const rim = around(43.5, N)
const lace = `<path d="M${rim.map(([x, y], i) => `${i ? '' : `${x} ${y}`}A7.200 7.200 0 0 1 ${rim[(i + 1) % N].join(' ')}`).join('')}Z" fill="#FFF3E9" stroke="#E2BDB0" stroke-width="1.100"/>${around(42.2, N, 0.5).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.500" fill="#E9C9BD"/>`).join('')}<circle cx="50" cy="50" r="37" fill="${CREAM}" stroke="#EBCFC3" stroke-width=".9"/>`
/** 蝴蝶結：兩個圈、兩條帶子、中間一個結。 */
const bow = (x, y, s = 1, turn = 0, fill = ROSE) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" fill="${fill}" stroke="${LINE}" stroke-width="${(s < 0.9 ? 1.05 : 1.3) / s}" stroke-linejoin="round" stroke-linecap="round"><path d="M-1 2Q-5 9 -9 13L-4.500 12.500L-3 16Q1 9 1 2ZM1 2Q5 9 9 13L4.500 12.500L3 16Q-1 9 -1 2Z"/><path d="M0 0Q-6 -9 -13 -7Q-17 0 -13 6Q-6 7 0 0ZM0 0Q6 -9 13 -7Q17 0 13 6Q6 7 0 0Z"/><path d="M-10 -1Q-6 -.5 -3 0M10 -1Q6 -.5 3 0" fill="none"/><rect x="-2.800" y="-3" width="5.600" height="6" rx="2.400"/></g>`
const rose = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${LINE}" stroke-width="${1 / s}" stroke-linejoin="round"><path d="M-6 3Q-12 2 -13 7Q-8 9 -5 5ZM6 3Q12 2 13 7Q8 9 5 5Z" fill="${SAGE}"/><circle r="6.500" fill="${ROSE}"/><path d="M-2.500 .5Q-2 -3 1 -2.500Q3.500 -1.500 2 1Q0 3 -3 2Q-5.500 -1 -2.500 -4Q2 -6 4.500 -2.500" fill="none"/></g>`
const pearls = (pts) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.900" fill="#FFFFFF" stroke="${LINE}" stroke-width=".8"/>`).join('')
/** d 是描線的部分，fills 是 [形狀, 顏色]。 */
const icon = (fills, d, extra = '') => svg(`${lace}<g transform="translate(50 50) scale(1.16) translate(-50 -50)"><g stroke="${LINE}" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round">${fills.map(([shape, c]) => `<path d="${shape}" fill="${c}"/>`).join('')}<path d="${d}" fill="none"/></g>${extra}</g>`)
const loose = (body, w, h) => svg(`<g stroke="${LINE}" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round">${body}</g>`, w, h)
const heart = (x, y, s) => `M${x} ${y}q${-9 * s} ${-7 * s} ${-5.5 * s} ${-12 * s}q${3.5 * s} ${-3 * s} ${5.5 * s} ${1.5 * s}q${2 * s} ${-4.5 * s} ${5.5 * s} ${-1.5 * s}q${3.5 * s} ${5 * s} ${-5.5 * s} ${12 * s}Z`
const dots = (list, c = ROSE, size = 1.6) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${size}" fill="${c}"/>`).join('')
const gear = around(17.5, 10).map(([x, y]) => `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`).join('')

save('dainty', {
  chat: icon([['M27 45Q27 31 50 31Q73 31 73 47Q73 63 50 63L38 72L40 62Q27 59 27 45Z', BLUSH]], 'M39 45H61M39 52H54', bow(66, 32, 0.72, 14)),
  sms: icon([['M26 38H74V68H26Z', CREAM], ['M26 38L50 56L74 38Z', BLUSH]], 'M26 68L43 51M74 68L57 51', bow(50, 50, 0.78)),
  character: icon([['M29 73Q29 57 42 55H58Q71 57 71 73Z', BLUSH], ['M37 42a13 13 0 1 0 26 0a13 13 0 1 0 -26 0', CREAM], ['M36 47Q31 26 50 25Q69 26 64 47Q64 40 60 36Q51 40 43 35Q37 39 36 47Z', '#EBD3BD']], 'M45 43v1.500M55 43v1.500M47 49q3 2 6 0', `${bow(50, 58, 0.6)}${dots([[42, 47], [58, 47]], ROSE, 1.7)}`),
  persona: icon([['M46 60H54L55 77Q50 80 45 77Z', BUTTER], ['M50 24Q69 24 69 42Q69 60 50 60Q31 60 31 42Q31 24 50 24Z', BUTTER], ['M50 29Q64 29 64 42Q64 55 50 55Q36 55 36 42Q36 29 50 29Z', SKY]], 'M42 47Q43 36 51 33M47 50Q49 48 50 45', `${bow(50, 63, 0.66)}${rose(50, 24, 0.55)}`),
  worldbook: icon([['M50 38Q38 31 24 34V66Q38 63 50 70Z', CREAM], ['M50 38Q62 31 76 34V66Q62 63 50 70Z', BLUSH]], 'M31 42Q38 41 44 44M31 49Q38 48 44 51M31 56Q38 55 44 58M56 44Q62 41 69 42M56 51Q62 48 69 49', `<path d="M50 38V72" stroke="${LINE}" stroke-width="1.500"/>${bow(50, 34, 0.7)}`),
  prompts: icon([['M50 26Q66 26 66 42Q66 50 60 55Q57 58 57 62H43Q43 58 40 55Q34 50 34 42Q34 26 50 26Z', BUTTER], ['M43 66H57V69Q57 74 50 74Q43 74 43 69Z', CREAM]], 'M45 61V48Q42 45 45 43Q48 43 48 48H52Q52 43 55 43Q58 45 55 48V61M27 32L23 30M73 32L77 30M50 21V17', bow(50, 63, 0.62)),
  space: icon([['M50 25L56.500 40L73 41.500L60.500 52L64.500 68L50 59.500L35.500 68L39.500 52L27 41.500L43.500 40Z', BUTTER]], 'M29 60v5M26.500 62.500h5M70 27v5M67.500 29.500h5', `${bow(50, 49, 0.62)}${dots([[33, 32], [70, 60]], ROSE, 1.5)}`),
  letters: icon([['M31 36L50 24L69 36V48H31Z', CREAM], ['M37 30H63V54H37Z', '#FFFFFF'], ['M28 42L50 57L72 42V70H28Z', BLUSH]], 'M43 37H57M43 43H54M28 70L44 54M72 70L56 54', `<circle cx="50" cy="59" r="6" fill="${ROSE}" stroke="${LINE}" stroke-width="1.300"/><path d="${heart(50, 63, 0.42)}" fill="${CREAM}"/>${bow(69, 32, 0.55, 18)}`),
  wallet: icon([['M36 42Q36 28 50 28Q64 28 64 42Z', CREAM], ['M31 42H69Q77 52 73 63Q69 73 50 73Q31 73 27 63Q23 52 31 42Z', BLUSH], ['M31 38H69Q71 38 71 41Q71 44 69 44H31Q29 44 29 41Q29 38 31 38Z', BUTTER]], 'M40 50Q36 58 40 66M60 50Q64 58 60 66', `<circle cx="47" cy="35" r="2.600" fill="${ROSE}" stroke="${LINE}" stroke-width="1.200"/><circle cx="53" cy="35" r="2.600" fill="${ROSE}" stroke="${LINE}" stroke-width="1.200"/>${bow(50, 57, 0.9)}${pearls([[37, 41], [43, 41], [50, 41], [57, 41], [63, 41]])}`),
  diary: icon([['M34 25H65Q69 25 69 29V69Q69 73 65 73H34Q31 73 31 70V28Q31 25 34 25Z', BLUSH], ['M31 28Q31 25 34 25H38V73H34Q31 73 31 70Z', ROSE], ['M46 33H62V41H46Z', CREAM]], 'M49 37H59M69 50H74V56H69', bow(54, 54, 0.82)),
  notes: icon([['M33 27H60L68 35V72H33Z', CREAM], ['M60 27V35H68Z', BLUSH], ['M63 48L75 36L79 40L67 52L62 53Z', BUTTER]], 'M40 40H56M40 47H57M40 54H54M40 61H50', bow(36, 28, 0.6, -14)),
  games: icon([['M37 38H63Q73 38 75 50Q78 66 70 66Q65 66 61 59H39Q35 66 30 66Q22 66 25 50Q27 38 37 38Z', BLUSH]], 'M37 46V54M33 50H41', `<g stroke="${LINE}" stroke-width="1.200"><circle cx="66" cy="47" r="2.600" fill="${ROSE}"/><circle cx="60" cy="53" r="2.600" fill="${BUTTER}"/></g>${bow(50, 36, 0.66)}`),
  music: icon([['M36 65a6.500 5.200 0 1 0 13 0a6.500 5.200 0 1 0 -13 0', ROSE], ['M57 60a6.500 5.200 0 1 0 13 0a6.500 5.200 0 1 0 -13 0', ROSE], ['M49 33L70 28V35L49 40Z', BLUSH]], 'M49 65V33L70 28V60', `${bow(49, 34, 0.62, -12)}${dots([[31, 44], [77, 44]], ROSE, 1.5)}`),
  weather: icon([['M47 37a11 11 0 1 1 22 0a11 11 0 1 1 -22 0', BUTTER], ['M33 66Q23 66 23 57Q23 49 32 48Q34 38 45 39Q54 40 56 48Q68 46 69 57Q69 66 59 66Z', CREAM]], 'M58 20V17M74 26L76.500 23.500M77 40H80M37 73l-1.500 3M46 73l-1.500 3M55 73l-1.500 3', bow(40, 61, 0.62)),
  calendar: icon([['M29 32H71V70Q71 72 69 72H31Q29 72 29 70Z', CREAM], ['M29 32Q29 29 32 29H68Q71 29 71 32V41H29Z', BLUSH]], 'M39 25V33M61 25V33', `${dots([[38, 49], [46, 49], [54, 49], [62, 49], [38, 57], [46, 57], [38, 65], [46, 65], [54, 65]], '#E3BFB4', 1.7)}<path d="${heart(60, 62, 0.62)}" fill="${ROSE}" stroke="${LINE}" stroke-width="1.100"/>${bow(50, 31, 0.6)}`),
  pomodoro: icon([['M30 52a20 20 0 1 0 40 0a20 20 0 1 0 -40 0', BLUSH], ['M35.500 52a14.500 14.500 0 1 0 29 0a14.500 14.500 0 1 0 -29 0', CREAM]], 'M50 52V43M50 52L56 55M50 28V32M36 69L32 74M64 69L68 74M50 40v.01M62 52v.01M50 64v.01M38 52v.01', bow(50, 28, 0.74)),
  'photo-wall': icon([['M34 25H66Q72 50 66 75H34Q28 50 34 25Z', BUTTER], ['M50 32Q62 32 62 49Q62 66 50 66Q38 66 38 49Q38 32 50 32Z', SKY], ['M40.500 58Q46 49 52 56Q56 50 60 57Q56 66 50 66Q44 66 40.500 58Z', SAGE]], 'M55 42a3 3 0 1 0 .01 0', `${bow(50, 25, 0.72)}${rose(50, 73, 0.5)}`),
  'his-phone': icon([['M37 23H63Q67 23 67 27V73Q67 77 63 77H37Q33 77 33 73V27Q33 23 37 23Z', BLUSH], ['M38 30H62V68H38Z', CREAM]], 'M47 72.500H53M46 26.500H54', `<path d="${heart(50, 56, 1)}" fill="${ROSE}" stroke="${LINE}" stroke-width="1.300"/>${bow(63, 27, 0.6, 20)}`),
  store: icon([['M31 41H69L73 73H27Z', BLUSH]], 'M41 47V36Q41 26 50 26Q59 26 59 36V47M35 66H65', bow(50, 55, 0.86)),
  settings: icon([[gear, BLUSH], ['M33 50a17 17 0 1 0 34 0a17 17 0 1 0 -34 0', BLUSH], ['M41 50a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', CREAM]], '', `<path d="${heart(50, 54.500, 0.62)}" fill="${ROSE}"/>${bow(50, 29, 0.6)}`),
  beautify: icon([['M42 24H58V34H42Z', ROSE], ['M40 34H60V40H40Z', BUTTER], ['M38 40H62Q66 40 66 44V70Q66 75 61 75H39Q34 75 34 70V44Q34 40 38 40Z', BLUSH], ['M39 49H61V66H39Z', CREAM]], 'M44 61Q47 53 50 58Q53 53 56 61', bow(50, 44, 0.7)),
  help: icon([['M28 47Q28 28 50 28Q72 28 72 47Q72 65 50 65L42 74L41 63Q28 60 28 47Z', CREAM]], 'M44 42Q44 36 50 36Q56 36 56 41.500Q56 45 50.500 47.500V51M50.500 56.500v.01', `${bow(67, 31, 0.66, 18)}${rose(32, 62, 0.5)}`),
  bow: svg(`${lace}${bow(50, 47, 1.7)}`),
  rose: svg(`${lace}<path d="M50 50V74M50 66Q42 66 40 59Q48 58 50 66M50 70Q58 70 60 63Q52 62 50 70" fill="${SAGE}" stroke="${LINE}" stroke-width="1.500" stroke-linejoin="round"/>${rose(50, 42, 1.7)}`),
  teacup: icon([['M30 42H64V54Q64 66 52 66H42Q30 66 30 54Z', BLUSH], ['M26 69H68Q64 74 47 74Q30 74 26 69Z', CREAM]], 'M64 46H69Q74 46 74 51Q74 57 64 57M40 36Q37 32 40 28M50 36Q47 32 50 28', rose(47, 54, 0.62)),
  shoes: icon([['M30 44Q32 66 46 74Q52 74 50 66Q44 58 42 44Q36 48 30 44Z', BLUSH], ['M70 44Q68 66 54 74Q48 74 50 66Q56 58 58 44Q64 48 70 44Z', BLUSH]], 'M32 40Q40 30 50 36Q60 30 68 40M34 34Q50 42 66 34', bow(50, 35, 0.72)),
  swan: icon([['M30 62Q28 50 42 50H58Q60 44 54 40Q46 34 50 28Q56 22 61 28L67 31L61 33Q58 34 62 40Q70 50 66 60Q62 68 48 68Q34 68 30 62Z', CREAM]], 'M38 56Q48 62 56 56M42 52Q50 56 56 52M57.500 29.500v.01M27 73Q34 70 41 73T55 73T69 73', bow(61, 45, 0.5, 20)),
  cake: icon([['M31 48H69V68Q69 71 66 71H34Q31 71 31 68Z', BLUSH], ['M31 48Q31 43 36 43H64Q69 43 69 48V54Q65 58 62 54Q58 58 54.500 54Q50 58 46 54Q42 58 38.500 54Q35 58 31 54Z', CREAM], ['M46 36a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0 -9 0', ROSE]], 'M50.500 32Q51 28 55 27', pearls([[38, 63], [46, 63], [54, 63], [62, 63]])),
})
save('dainty-decor', {
  // 時鐘旁邊的：浮雕像框裡的小貓，繫著蝴蝶結。
  mascot: loose(`<path d="M56 8Q92 8 92 52Q92 96 56 96Q20 96 20 52Q20 8 56 8Z" fill="#FFF3E9" stroke="#E2BDB0"/><path d="M56 15Q85 15 85 52Q85 89 56 89Q27 89 27 52Q27 15 56 15Z" fill="${BLUSH}"/><path d="M34 80Q36 64 47 61Q38 56 39 45L40 32L49 38Q56 36 63 38L72 32L73 45Q74 56 65 61Q76 64 78 80Q68 89 56 89Q44 89 34 80Z" fill="${CREAM}"/><path d="M48 47v2M64 47v2M53 53.500q1.500 2 3 0q1.500 2 3 0M36 50L43 51M36 55L43 54M76 50L69 51M76 55L69 54" fill="none"/>${dots([[46, 54], [66, 54]], ROSE, 2.4)}${bow(56, 66, 0.95)}${pearls(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [56 + 36 * Math.cos(a), 52 + 44 * Math.sin(a)] }))}`, 112, 104),
  bow: svg(bow(34, 20, 1.9), 68, 54),
  sprig: loose(`<path d="M8 40Q24 24 52 26" fill="none"/><path d="M18 31Q12 24 16 17Q23 22 20 29ZM29 26Q25 17 31 11Q36 18 32 25ZM22 33Q30 38 28 45Q19 43 20 35ZM36 27Q45 32 44 39Q35 38 34 30Z" fill="${SAGE}"/>${rose(54, 26, 1.1)}`, 72, 50),
  pearls: svg(`<path d="M3 4Q40 34 77 4" fill="none" stroke="${LINE}" stroke-width=".8"/>${pearls(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [3 + 74 * t, 4 + 60 * t * (1 - t)] }))}<path d="${heart(40, 32, 0.8)}" fill="${ROSE}" stroke="${LINE}" stroke-width="1.100" stroke-linejoin="round"/>`, 80, 36),
})
