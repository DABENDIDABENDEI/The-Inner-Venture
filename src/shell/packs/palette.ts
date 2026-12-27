// 自製美化包的配色：使用者挑七個顏色，其他細線、陰影、次要文字的顏色都從這七個算出來。
// 算出來的變數和 plain.css 是同一組，所以沒算到的（圓角、光暈）就用純色的。
export const PALETTE_KEYS = ['paper', 'text', 'card', 'button', 'accent', 'mine', 'his'] as const
export type PaletteKey = (typeof PALETTE_KEYS)[number]
/** 都是 #RRGGBB。mine、his 是聊天裡自己和對方的氣泡。 */
export type Palette = Record<PaletteKey, string>
type Rgb = [number, number, number]

const palette = (...c: [string, string, string, string, string, string, string]): Palette =>
  Object.fromEntries(PALETTE_KEYS.map((k, i) => [k, c[i]])) as Palette
/** 起始配色：背景、文字、卡片、按鈕、強調色、我的氣泡、對方的氣泡。 */
export const PRESETS = {
  white: palette('#FFFFFF', '#1C1C1E', '#F5F5F7', '#1C1C1E', '#C2336A', '#FCDDE8', '#F1F1F3'),
  cream: palette('#FFFBF3', '#40382C', '#F8EFDF', '#DD9B34', '#A8501C', '#F9D9B0', '#F5EDE0'),
  pink: palette('#FFF5F8', '#4A2E3A', '#FFE4EC', '#C93C71', '#B92E62', '#FFC9DB', '#FFFFFF'),
  blue: palette('#F3F8FF', '#24344F', '#E0ECFB', '#3D74C7', '#2F62B3', '#BFD9FA', '#FFFFFF'),
  green: palette('#F5FAF3', '#2C3D2E', '#E2EFDD', '#447C4C', '#38713F', '#C6E5C4', '#FFFFFF'),
  purple: palette('#F9F6FF', '#3A3054', '#ECE5FA', '#7A5CC4', '#6746B5', '#DACBF8', '#FFFFFF'),
}
export type PresetId = keyof typeof PRESETS
export const PRESET_IDS = Object.keys(PRESETS) as PresetId[]

export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const hex = (c: number[]): string => `#${c.map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
/** t：混進多少 b（0～1）。 */
export const mix = (a: string, b: string, t: number): string => hex(rgb(a).map((n, i) => n + (rgb(b)[i] - n) * t))
const fade = (c: string, a: number): string => `rgb(${rgb(c).join(' ')} / ${Math.round(a * 100)}%)`

function luminance(c: string): number {
  const [r, g, b] = rgb(c).map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
export const isDark = (c: string): boolean => luminance(c) < 0.18
const INK = '#1C1C1E'
const PEARL = '#F5F5F7'
/** 放在這個底色上的字，黑或白哪個清楚用哪個。 */
export const inkOn = (bg: string): string => (contrast(INK, bg) >= contrast('#FFFFFF', bg) ? INK : '#FFFFFF')

/** 同一個色相，換飽和度上限和亮度（0～1）。 */
function tone(c: string, maxS: number, l: number): string {
  const [r, g, b] = rgb(c).map((n) => n / 255)
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)]
  const d = max - min
  const s = Math.min(maxS, d ? d / (1 - Math.abs(max + min - 1)) : 0)
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  const at = (n: number): number => {
    const k = (n + h * 2) % 12
    return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
  }
  return hex([at(0), at(8), at(4)])
}
/** 往白色調，直到在這個底上看得清楚。 */
function lift(c: string, bg: string, min: number): string {
  let out = c
  for (let t = 0; t <= 1 && contrast(out, bg) < min; t += 0.05) out = mix(c, '#FFFFFF', t)
  return out
}

/** 深色模式的配色，從淺色的算。本來就挑深色底的照用；白底配黑底。 */
export function darkOf(p: Palette): Palette {
  if (isDark(p.paper)) return { ...p }
  const paper = p.paper.toUpperCase() === '#FFFFFF' ? '#000000' : tone(p.card, 0.3, 0.07)
  return {
    paper, text: PEARL, card: tone(p.card, 0.25, 0.13),
    button: isDark(p.button) && contrast(p.button, '#000000') < 3 ? PEARL : lift(p.button, paper, 4),
    accent: lift(p.accent, paper, 6), mine: tone(p.mine, 0.42, 0.27), his: tone(p.card, 0.2, 0.17),
  }
}

/** 有固定意思的顏色（刪除、完成、經期、待辦），只看底色深淺。 */
const FIXED = {
  light: {
    '--scrim': 'rgb(0 0 0 / 38%)', '--danger': '#C22F3D', '--ok': '#2F7D55', '--rose-rgb': '214 74 122', '--rose-soft-rgb': '226 122 158',
    '--lemon-rgb': '138 104 10', '--mint-rgb': '46 128 138', '--lilac-rgb': '126 92 172', '--art-plate': 'initial',
  },
  dark: {
    '--scrim': 'rgb(0 0 0 / 62%)', '--danger': '#FF9AA5', '--ok': '#9EE2C0', '--rose-rgb': '255 143 184', '--rose-soft-rgb': '255 198 221',
    '--lemon-rgb': '242 230 160', '--mint-rgb': '150 212 224', '--lilac-rgb': '198 166 232', '--art-plate': PEARL,
  },
}
const SURFACES = ['--glass-bg', '--icon-bg', '--pack-card', '--panel-bg', '--row-bg', '--stick-bg', '--round-btn-bg', '--ghost-bg']

export function paletteVars(p: Palette): Record<string, string> {
  const { paper, text, card, button, accent } = p
  const dark = isDark(paper)
  const faint = mix(text, paper, 0.34)
  const ink = rgb(text).join(' ')
  const base = rgb(paper).join(' ')
  return {
    ...FIXED[dark ? 'dark' : 'light'],
    ...Object.fromEntries(SURFACES.map((k) => [k, card])),
    '--pack-paper': paper, '--pack-read': paper, '--glass-solid': dark ? mix(paper, card, 0.75) : mix(paper, card, 0.1),
    '--text': text, '--text-soft': mix(text, paper, 0.22), '--text-faint': faint, '--pack-soft': faint,
    '--glass-border': fade(text, 0.1), '--row-border': fade(text, 0.08), '--hairline': fade(text, 0.13), '--ghost-border': fade(text, 0.2), '--track': fade(text, 0.2),
    '--pill-bg': button, '--pill-text': inkOn(button), '--pack-pill': button, '--pack-pill-text': inkOn(button),
    '--control': button, '--switch-on': button, '--switch-dot': inkOn(button),
    '--accent': accent, '--accent-soft': mix(paper, accent, dark ? 0.32 : 0.15), '--pack-ink': accent,
    '--badge-bg': accent, '--badge-text': inkOn(accent), '--arc-from': mix(accent, paper, 0.5), '--arc-to': accent,
    '--bubble-bg': p.his, '--bubble-user-bg': p.mine, '--bubble-user-text': inkOn(p.mine),
    '--ink-rgb': ink, '--line-rgb': ink, '--halo-rgb': base, '--well-rgb': base, '--shadow-rgb': dark ? '0 0 0' : ink,
    '--space-cover': `linear-gradient(${mix(card, text, 0.06)}, ${mix(card, text, 0.06)})`,
  }
}

/** 字會看不清楚的地方：文字疊在背景、卡片、對方的氣泡上，或強調色疊在背景上。 */
export function weakSpots(p: Palette): ('paper' | 'card' | 'his' | 'accent')[] {
  const weak = (['paper', 'card', 'his'] as const).filter((k) => contrast(p.text, p[k]) < 4.5)
  return contrast(p.accent, p.paper) < 3 ? [...weak, 'accent'] : weak
}
