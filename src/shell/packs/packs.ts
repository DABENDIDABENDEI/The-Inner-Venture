// 首頁套組：一套圖示＋組件樣子＋配色。純色是預設（白底或黑底、線條圖示）；其他套組的圖放在 art/<套組>/，樣式在同名的 css。
// 圖檔名稱：App 用功能 id（外殼的 App 用 settings、beautify、help），其他名字是可以自由換上去的小圖。
import { ICON_NAMES, type IconName } from '@/ui'

export type BuiltinPack = 'plain' | 'glass' | 'cookie' | 'blob' | 'ink' | 'plush' | 'dream' | 'dainty' | 'crayon' | 'wash' | 'cottage'
/** 使用者自己做的（見 mine.ts）。 */
export type MyPackId = `my-${string}`
export type PackId = BuiltinPack | MyPackId
export const PACKS: BuiltinPack[] = ['plain', 'glass', 'cookie', 'blob', 'ink', 'plush', 'dream', 'dainty', 'crayon', 'wash', 'cottage']
/** 每一套的底色，白天和夜間；和各套 css 裡的 --pack-paper 一樣，給要同時畫兩種的預覽用。玻璃和夢核是漸層。 */
export const PAPERS: Record<BuiltinPack, { day: string; night: string }> = {
  plain: { day: '#FFFFFF', night: '#000000' },
  glass: { day: 'linear-gradient(180deg, #4C7DB2 0%, #6596B2 56%, #829E90 100%)', night: 'linear-gradient(180deg, #0E1433 0%, #2B3A78 80%, #3A4B8E 100%)' },
  cookie: { day: '#FFFBF3', night: '#352B33' },
  blob: { day: '#FAF6F1', night: '#2D302D' },
  ink: { day: '#FDFCF9', night: '#1E1D20' },
  plush: { day: '#F3F6EA', night: '#222A25' },
  dream: { day: 'linear-gradient(180deg, #C6E0FF 0%, #DDF1F6 52%, #FFF3D4 100%)', night: 'linear-gradient(180deg, #12183C 0%, #1D2C5A 56%, #2C4A6E 100%)' },
  dainty: { day: '#FBF4ED', night: '#2E2426' },
  crayon: { day: '#FFFDF6', night: '#26242A' },
  wash: { day: '#F7F1E4', night: '#211F1E' },
  cottage: { day: '#FBF3E3', night: '#252A3A' },
}
/** 沒選套組，或桌面只換圖示時的樣子。 */
export const BASE_PACK: BuiltinPack = 'plain'
/** 編號會寫進樣式的選擇器，格式要嚴格。 */
export const isMine = (v: unknown): v is MyPackId => typeof v === 'string' && /^my-[0-9a-f]{32}$/.test(v)
export const isPack = (v: unknown): v is PackId => PACKS.includes(v as BuiltinPack) || isMine(v)

/** 可以各自挑套組的地方：桌面（含鎖屏）、聊天、其他 App（含設定）。 */
export type PackPlace = 'home' | 'chat' | 'apps'
export const PACK_PLACES: PackPlace[] = ['home', 'chat', 'apps']
/** 每個地方用哪一套；icons 是桌面只換圖示，其他維持純色。 */
export type PackPicks = Record<PackPlace, PackId> & { icons: boolean }

/** 把存過的選擇補齊。舊版只有一套加一個範圍（all 整個、home 只有桌面、icons 只換圖示），聊天沒記過，用純色。 */
export function readPicks(saved: unknown, old: { pack?: unknown; scope?: unknown } = {}): PackPicks {
  if (saved && typeof saved === 'object') {
    const s = saved as Partial<Record<keyof PackPicks, unknown>>
    const at = (place: PackPlace) => (isPack(s[place]) ? s[place] : BASE_PACK)
    return { home: at('home'), chat: at('chat'), apps: at('apps'), icons: s.icons === true }
  }
  // 玻璃是以前的預設，存著的不算自己選的，換成新的預設。
  const home = isPack(old.pack) && old.pack !== 'glass' ? old.pack : BASE_PACK
  const part = old.scope === 'home' || old.scope === 'icons'
  return { home, chat: BASE_PACK, apps: part ? BASE_PACK : home, icons: old.scope === 'icons' }
}

const files = import.meta.glob<string>(['./art/*/*.svg', '!./art/{blob,ink,dream,dainty,crayon,wash,cottage}*/*.svg'], { eager: true, query: '?url', import: 'default' })
/** 畫得比較細的幾套：不嵌進主程式，用到才下載。 */
const rich = import.meta.glob<string>('./art/{blob,ink,dream,dainty,crayon,wash,cottage}*/*.svg', { eager: true, query: '?url&no-inline', import: 'default' })
const urls = new Map(Object.entries({ ...files, ...rich }).map(([path, url]) => [path.slice('./art/'.length, -'.svg'.length), url]))

/** 圖示選擇：'cookie/cat' 是套組的圖，'line/heart' 是線條圖示。 */
export type ArtId = string

/** 只有圖示、不是一整套的圖庫。 */
export const ART_SETS = ['cookie', 'blob', 'ink', 'plush', 'dream', 'dainty', 'crayon', 'wash', 'cottage', 'animals'] as const
/** 餅乾用自己的圖，其他的在 <套組>-decor/mascot；沒有畫的就沒有。 */
const MASCOTS: Partial<Record<PackId, ArtId>> = { cookie: 'cookie/biscuit' }

export const artUrl = (id: ArtId): string => urls.get(id) ?? ''
/** 這張圖是哪一組的（'ink/cat'、'ink-decor/peek' 都是 ink）；給套組的樣式認圖用，例如夜間反白。 */
const sets = new Map([...urls].map(([id, url]) => [url, id.split(/[-/]/)[0]]))
export const artSet = (url: string): string | undefined => sets.get(url)
/** 圖後面底板的顏色（實際色號在 tile.css）；只有毛絨夾的圖有。 */
export type Tone = 'green' | 'blue' | 'oat' | 'pink' | 'yellow'
const TONES: Record<Tone, string[]> = {
  green: ['chat', 'games', 'pomodoro', 'bubble-bunny'],
  blue: ['weather', 'sms', 'worldbook', 'music', 'beautify', 'help', 'folder-cat', 'bubble-seal', 'cloud-sleep'],
  yellow: ['space', 'prompts', 'notes', 'settings', 'wallet'],
  oat: ['letters', 'his-phone', 'character', 'photo-wall', 'folder-dog', 'paw'],
  pink: ['diary', 'persona', 'store', 'calendar', 'folder-bunny'],
}
const tones = new Map(Object.entries(TONES).flatMap(([tone, names]) => names.map((n) => [urls.get(`plush/${n}`), tone as Tone] as const)))
export const artTone = (url: string): Tone | undefined => tones.get(url)
export const packArts = (pack: string): ArtId[] => [...urls.keys()].filter((k) => k.startsWith(`${pack}/`)).sort()
/** 時鐘旁邊的小插圖。 */
export const mascotOf = (pack: PackId): string => artUrl(MASCOTS[pack] ?? `${pack}-decor/mascot`)
export function lineIcon(id: ArtId): IconName | '' {
  const name = id.startsWith('line/') ? id.slice(5) : ''
  return ICON_NAMES.includes(name as IconName) ? (name as IconName) : ''
}

/** 桌面鍵（app:chat、shell:settings）去掉前面的種類，就是圖檔名稱。 */
export const iconName = (key: string): string => key.slice(key.indexOf(':') + 1)
/** 桌面鍵在某一套裡的圖；那一套沒有畫就回空字串，改用線條圖示。 */
export const artOf = (pack: PackId, key: string): string => artUrl(`${pack}/${iconName(key)}`)
