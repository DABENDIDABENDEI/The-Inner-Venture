// 外觀的小規則：封面、照片的漸層和每個人的主頁連結。套組可以用 --photo-1～6 換掉漸層。
import { featureRoute } from '@/core/feature'
import { PAPERS, type Paper, type Someone, type SpacePost } from '../types'

const TONES = [
  'linear-gradient(160deg, #FFE3EE 0%, #B7C6FF 60%, #5C6FB8 100%)',
  'radial-gradient(circle at 30% 30%, #FFF4D6 0, #8FA6F0 50%, #2B3A78 100%)',
  'linear-gradient(200deg, #C9F0FF 0%, #9FB6FF 50%, #F7C8E0 100%)',
  'radial-gradient(circle at 70% 70%, #FFD6E8 0, #A8B8F5 45%, #3A4B8E 100%)',
  'linear-gradient(180deg, #2B3A78 0%, #7A8CE0 55%, #FFE9C9 100%)',
  'radial-gradient(circle at 50% 20%, #FFFFFF 0, #FFE3EE 30%, #9AA9E8 100%)',
]
/** 四個粉彩色，兩兩搭配。 */
const TINTS = ['rose', 'lemon', 'mint', 'lilac']
const tint = (i: number, alpha = 1): string => `rgb(var(--paper-${TINTS[i % TINTS.length]}-rgb) / ${alpha})`
/** 路人的頭像：照名字配色，同一個人永遠同一種。 */
export function passerTone(name: string): string {
  const n = hashOf(name)
  return `radial-gradient(circle at ${25 + n % 50}% 22%, ${tint(n)}, ${tint(n + 1 + (n >> 3) % 3, 0.75)} 62%, ${tint(n + 2, 0.6)}), rgb(var(--paper-base-rgb))`
}

const sky = (stops: string[], base = 'base'): string => `linear-gradient(180deg, ${stops.join(', ')}), rgb(var(--paper-${base}-rgb))`
const STAR = ['18% 22%', '38% 12%', '62% 26%', '81% 14%', '72% 44%', '28% 46%'].map((at, i) => `radial-gradient(circle at ${at}, rgb(var(--paper-base-rgb) / 0.9) 0 ${i % 2 ? 1 : 1.6}px, transparent 2.4px)`).join(', ')
/** 明信片的天色照畫面裡有什麼決定；看不出來就用照片的漸層。 */
const SCENES: [RegExp, string][] = [
  [/夜|月|星|灯|燈|深|烟火|煙火/, `${STAR}, ${sky([tint(3, 0.18), tint(3, 0.55) + ' 55%', tint(0, 0.7)], 'ink')}`],
  [/海|水|雨|河|湖|沙滩|沙灘|鱼|魚|泳/, sky([tint(1, 0.7), tint(2, 0.85) + ' 42%', tint(2, 0.35)])],
  [/傍晚|夕|晚霞|黄昏|黃昏|云|雲|天空/, sky([tint(3, 0.75), tint(0, 0.9) + ' 48%', tint(1, 0.8)])],
  [/阳光|陽光|太阳|太陽|早|饭|飯|菜|汤|湯|布丁|咖啡|面包|麵包|猫|貓/, sky([tint(1, 0.95), tint(0, 0.6) + ' 60%', tint(3, 0.5)])],
  [/花|草|树|樹|叶|葉|山|公园|公園/, sky([tint(2, 0.6), tint(1, 0.6) + ' 45%', tint(0, 0.7)])],
]
export const sceneTone = (what: string): string => SCENES.find(([word]) => word.test(what))?.[1] ?? toneOf(hashOf(what))
/** 只有一兩句話時，有時候寫成彩色底的大字；全部都是就太吵了。 */
export function paperFor(text: string, scenes: string[]): Paper | undefined {
  const n = hashOf(text)
  return scenes.length || text.length > 32 || n % 2 ? undefined : PAPERS[(n >> 1) % PAPERS.length]
}
export interface MediaItem { assetId?: string; caption?: string; tone?: number }
export const mediaOf = (post: Pick<SpacePost, 'photos' | 'images' | 'scenes'>): MediaItem[] => [
  ...(post.images ?? []).map((assetId) => ({ assetId })), ...(post.scenes ?? []).map((caption) => ({ caption })), ...post.photos.map((tone) => ({ tone })),
]

export const COVERS = TONES.length + 1
export function toneOf(n: number): string {
  const i = Math.abs(n) % TONES.length
  return `var(--photo-${i + 1}, ${TONES[i]})`
}
/** 第 0 款是主題自己的封面。 */
export const coverOf = (n: number): string => (n % COVERS === 0 ? 'var(--space-cover), var(--glass-bg)' : toneOf(n - 1))
export const hashOf = (s: string): number => [...s].reduce((n, ch) => (n * 31 + ch.codePointAt(0)!) % 9973, 7)

export function personRoute({ author, characterId, passerId }: Someone) {
  if (author === 'him' && characterId) return featureRoute('space', 'person', { c: characterId })
  if (author === 'passer' && passerId) return featureRoute('space', 'person', { p: passerId })
}
