// 外觀的小規則：封面、路人的顏色和每個人的主頁連結。套組可以用 --photo-1～6 換掉封面。
import { featureRoute } from '@/core/feature'
import { PAPERS, type Paper, type Someone, type SpacePost } from '../types'

/** 四個粉彩色，兩兩搭配。 */
const TINTS = ['rose', 'lemon', 'mint', 'lilac']
const tint = (i: number, alpha = 1): string => `rgb(var(--paper-${TINTS[i % TINTS.length]}-rgb) / ${alpha})`
/** 封面：同一個顏色由深到淺，不搶眼。 */
const TONES = [3, 0, 2, 1, 3, 0].map((i, k) => `linear-gradient(${k % 2 ? 200 : 160}deg, ${tint(i, k > 3 ? 0.7 : 0.55)}, ${tint(k > 3 ? 2 : i, 0.25)})`)
/** 路人的頭像：照名字挑一個顏色，同一個人永遠同一種。 */
export const passerTone = (name: string): string => tint(hashOf(name), 0.9)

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
