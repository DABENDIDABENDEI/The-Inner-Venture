// 印章：一方一方的章，蓋在紙上。有的刻掉圖案（白文），有的留下線條（朱文），印泥有五種顏色，邊角會缺一點。
import { dice, r, save, svg } from './lib.mjs'

const PASTE = { red: '#C43E2B', blue: '#34506F', moss: '#5F7350', ochre: '#C58A2E', ink: '#35302D' }
const PAPER = '#FBF3E2'
/** 印得不勻：細細的白點，邊緣也不齊。 */
const WORN = '<filter id="s" filterUnits="userSpaceOnUse" x="0" y="0" width="112" height="108"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="3" seed="8" result="a"/><feDisplacementMap in="SourceGraphic" in2="a" scale="2" xChannelSelector="R" yChannelSelector="G" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="5" result="c"/><feColorMatrix in="c" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 7.5" result="d"/><feComposite in="b" in2="d" operator="in"/></filter>'
const FORM = {
  square: 'M9 8L91 7L93 50L91 92L50 94L8 91L7 50Z',
  tall: 'M20 5L80 6L82 50L80 95L19 94L18 50Z',
  wide: 'M5 19L95 18L96 50L94 82L6 83L4 50Z',
  round: 'M50 5C78 5 95 24 95 50S77 95 50 95S5 77 5 50S22 5 50 5Z',
  oval: 'M50 3C74 3 86 24 86 50S73 97 50 97S14 76 14 50S26 3 50 3Z',
  gourd: 'M50 4C64 4 71 13 70 23C69 30 66 33 67 37C82 42 90 54 89 68C88 86 72 96 50 96S12 86 11 68C10 54 18 42 33 37C34 33 31 30 30 23C29 13 36 4 50 4Z',
  leaf: 'M6 94V46C6 22 24 6 48 6H94V54C94 78 76 94 52 94Z',
  eight: 'M30 7H70L93 30V70L70 93H30L7 70V30Z',
}
const chips = (name, color) => { const q = dice(name); return Array.from({ length: 4 }, () => { const a = q.next() * 6.28; return `<circle cx="${r(50 + 46 * Math.cos(a))}" cy="${r(50 + 46 * Math.sin(a))}" r="${r(1.5 + q.next() * 2.4)}" fill="${color}"/>` }).join('') }
/** 白文：整塊印泥，圖案刻掉。lines：線；solid：整塊刻掉；keep：刻掉的裡面再留的。 */
const carved = (form, paste, { lines = '', solid = '', keep = '', w = 5 }) => ({ form, paste, body: `<path d="${FORM[form]}" fill="${PASTE[paste]}"/>${solid ? `<path d="${solid}" fill="${PAPER}"/>` : ''}${keep ? `<path d="${keep}" fill="${PASTE[paste]}" stroke="${PASTE[paste]}" stroke-width="2"/>` : ''}${lines ? `<path d="${lines}" fill="none" stroke="${PAPER}" stroke-width="${w}"/>` : ''}` })
/** 朱文：留下邊框和線條。 */
const raised = (form, paste, { lines = '', solid = '', cut = '', w = 5 }) => ({ form, paste, body: `<path d="${FORM[form]}" fill="${PAPER}" stroke="${PASTE[paste]}" stroke-width="6.5" transform="translate(3.5 3.5) scale(.93)"/>${solid ? `<path d="${solid}" fill="${PASTE[paste]}"/>` : ''}${cut ? `<path d="${cut}" fill="none" stroke="${PAPER}" stroke-width="3.4"/>` : ''}${lines ? `<path d="${lines}" fill="none" stroke="${PASTE[paste]}" stroke-width="${w}"/>` : ''}` })
const ring = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0Z`
const ray = (x, y, a, b, n, from = 0) => Array.from({ length: n }, (_, i) => { const t = from + (i / n) * Math.PI * 2; return `M${r(x + a * Math.cos(t))} ${r(y + a * Math.sin(t))}L${r(x + b * Math.cos(t))} ${r(y + b * Math.sin(t))}` }).join('')
const petal = (x, y, s, n = 5) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return ring(r(x + s * Math.cos(a)), r(y + s * Math.sin(a)), r(s * 0.56)) }).join('')

const icons = {
  chat: carved('round', 'red', { lines: 'M22 28H62V52H42L31 62V52H22ZM70 40H79V65H72V76L60 65H46', w: 5.4 }),
  sms: raised('wide', 'blue', { solid: 'M22 52C36 50 42 42 46 30C52 36 54 42 60 46C68 44 76 38 86 26C82 46 74 56 62 62L74 72L54 66C42 70 30 64 22 52Z', lines: '', cut: 'M46 54Q56 56 66 48' }),
  character: raised('square', 'red', { solid: 'M50 78L16 42A48 48 0 0 1 84 42Z', cut: 'M50 78L28 32M50 78L40 27M50 78L50 24M50 78L60 27M50 78L72 32', lines: 'M50 76V86' }),
  persona: carved('tall', 'ink', { solid: 'M34 30H66V80Q50 90 34 80Z', keep: `${ring(50, 48, 6)}M40 70Q40 58 50 58T60 70Z`, lines: 'M50 30V20M42 20H58' }),
  worldbook: carved('square', 'moss', { lines: 'M22 22V78M36 22V78M50 22V78M64 22V78M78 22V78', w: 8 }),
  prompts: carved('oval', 'red', { lines: 'M50 14V24M36 26H64M36 70H64M50 72V86M42 82L42 90M58 82L58 90', solid: 'M36 30H64C74 38 74 58 64 66H36C26 58 26 38 36 30Z', keep: 'M43 32C38 42 38 54 43 64M50 32V64M57 32C62 42 62 54 57 64', w: 5 }),
  space: carved('round', 'blue', { solid: 'M58 16C36 18 24 34 26 54S48 86 70 78C50 74 42 60 42 46S48 22 58 16Z', lines: 'M52 50Q60 42 68 50T84 50M56 62Q64 54 72 62T86 62', w: 4.4 }),
  letters: raised('tall', 'red', { solid: 'M38 18H62V82H38Z', cut: 'M50 28V38M50 46V56M50 64V74', lines: 'M28 18V82M72 18V82', w: 3.6 }),
  wallet: carved('round', 'ochre', { lines: `${ring(50, 50, 33)}M38 38H62V62H38ZM50 22V31M50 69V78M22 50H31M69 50H78`, w: 5 }),
  diary: carved('tall', 'blue', { solid: 'M50 18H70V50H50Z', lines: 'M34 12V88M34 24H24M34 40H24M34 56H24M34 72H24', keep: 'M60 24V44', w: 4 }),
  notes: raised('leaf', 'ink', { solid: 'M80 14L87 21L56 54L48 46ZM46 48L54 56C50 68 40 74 26 78C32 70 34 56 46 48Z', lines: 'M50 80H74', w: 4.4 }),
  games: raised('square', 'moss', { lines: 'M14 36H86M14 50H86M14 64H86M36 14V86M50 14V86M64 14V86', solid: `${ring(36, 36, 8.5)}${ring(50, 50, 8.5)}${ring(64, 64, 8.5)}${ring(64, 36, 8.5)}`, cut: `${ring(50, 50, 4.6)}${ring(64, 36, 4.6)}`, w: 2.8 }),
  music: carved('gourd', 'red', { solid: 'M50 40C66 42 74 54 74 66C74 78 64 86 50 86S26 78 26 66C26 54 34 42 50 40Z', lines: 'M50 14V44M42 20H58M42 28H58', keep: 'M42 74H58M46 52V72M54 52V72', w: 4.4 }),
  weather: carved('eight', 'blue', { solid: 'M14 48C18 28 34 20 50 20S82 28 86 48C72 42 62 44 50 50C38 44 28 42 14 48Z', lines: 'M50 50V76Q50 84 58 82M26 58L22 70M36 62L32 74M68 62L64 74M78 58L74 70', w: 4.4 }),
  calendar: raised('round', 'ochre', { solid: ring(50, 50, 13), lines: ray(50, 50, 20, 34, 12), w: 4.6 }),
  pomodoro: carved('tall', 'red', { solid: 'M32 26H68C68 42 56 44 53 50C56 56 68 58 68 74H32C32 58 44 56 47 50C44 44 32 42 32 26Z', lines: 'M28 20H72M28 80H72', keep: 'M40 70Q50 60 60 70Z', w: 6 }),
  'photo-wall': carved('wide', 'moss', { solid: 'M16 72L34 40L44 54L58 30L84 72Z', lines: ring(76, 34, 6), keep: 'M34 52L30 64M58 44L52 60M58 44L66 60', w: 4.6 }),
  'his-phone': carved('tall', 'ink', { lines: 'M33 22H67V78H33ZM44 86H56', solid: 'M50 62C36 52 38 40 45 40C49 40 50 44 50 46C50 44 51 40 55 40C62 40 64 52 50 62Z', w: 4.4 }),
  store: raised('gourd', 'ochre', { solid: 'M22 56H78L72 84H28Z', cut: 'M26 65H75M28 75H73M40 56V84M50 56V84M60 56V84', lines: 'M30 56C32 26 68 26 70 56', w: 4.6 }),
  settings: carved('eight', 'ink', { lines: 'M50 16L84 50L50 84L16 50ZM30 30H70V70H30ZM50 16V30M50 70V84M16 50H30M70 50H84', solid: ring(50, 50, 9), w: 4.6 }),
  beautify: carved('round', 'red', { solid: petal(50, 46, 18), keep: `${ring(50, 46, 5)}${ray(50, 46, 6, 15, 5, -Math.PI / 2)}`, lines: 'M30 84Q50 74 72 82', w: 4.6 }),
  help: raised('round', 'blue', { lines: `${ring(50, 50, 24)}${ray(50, 50, 30, 36, 8)}`, solid: 'M50 24L57 50L50 76L43 50Z', cut: 'M43 50H57', w: 4 }),
  bamboo: carved('tall', 'moss', { lines: 'M44 12V34M44 40V62M44 68V90M44 38L66 24M44 38L68 42M44 66L26 54M44 66L28 74', w: 6 }),
  mountain: raised('leaf', 'moss', { solid: 'M14 80L36 42L46 56L60 30L84 80Z', cut: 'M36 42L32 62M60 30L56 56M60 30L70 56', lines: ring(36, 26, 6), w: 4 }),
  koi: carved('oval', 'red', { solid: 'M50 16C66 26 68 48 56 64C62 70 66 78 62 86C56 80 52 78 50 72C46 80 40 84 34 84C34 76 38 70 44 64C32 48 34 26 50 16Z', keep: 'M42 36Q50 42 58 36M41 46Q50 52 59 46M44 56Q50 60 56 56' }),
}
save('wash', Object.fromEntries(Object.entries(icons).map(([name, { body, form }]) => [name, svg(`${WORN}<g filter="url(#s)" stroke-linejoin="miter">${body}${form === 'wide' || form === 'tall' ? '' : chips(name, PAPER)}</g>`)])))
const stamp = (body, w, h) => svg(`${WORN}<g filter="url(#s)" stroke-linejoin="round">${body}</g>`, w, h)
const put = (name, x, y, s, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${icons[name].body}</g>`
save('wash-decor', {
  // 時鐘旁邊的：三方章疊著蓋，一紅一藍一黃。
  mascot: stamp(`${put('beautify', 30, 2, 0.76)}${put('mountain', 0, 48, 0.56, -3)}${put('calendar', 60, 58, 0.48, 4)}`, 112, 108),
  seal: stamp(`<path d="M4 4L37 3L38 37L3 38Z" fill="${PASTE.red}"/><path d="M12 11V30M20 11V30M29 11V30M12 20H29" fill="none" stroke="${PAPER}" stroke-width="3.400"/>`, 41, 41),
  bamboo: svg(`<g fill="${PASTE.moss}"><path d="M4 58L8 60L34 34L30 31ZM33 30L37 33L58 10L55 8Z"/><path d="M34 32C44 24 58 24 70 30C56 36 44 38 34 32ZM34 33C46 36 54 46 56 58C44 52 36 44 34 33ZM54 10C62 6 72 8 80 14C70 18 60 18 54 10ZM30 34C22 26 20 16 22 6C32 14 34 24 30 34Z"/></g>`, 84, 64),
  // 擺在卡片上緣的：一把茶壺。
  teapot: svg(`<path d="M14 18C14 12 24 9 34 9S54 12 54 18C56 26 52 36 44 38H24C16 36 12 26 14 18Z" fill="${PASTE.ink}"/><path d="M15 20C8 20 6 15 2 12C4 22 8 29 16 31ZM54 16C66 12 68 30 52 32" fill="none" stroke="${PASTE.ink}" stroke-width="3.400" stroke-linejoin="round"/><path d="M27 9Q34 2 41 9Z" fill="${PASTE.red}"/><path d="M26 24H42M34 18V31" stroke="${PAPER}" stroke-width="2.200"/>`, 68, 40),
})
