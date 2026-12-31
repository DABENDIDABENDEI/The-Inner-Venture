// 封面：有真的圖就用圖，沒有就用漸層（設計稿裡的那幾種）。漸層用編號挑，超出範圍就繞回來。套組可以用 --cover-1～8 換掉。
import { md5 } from './md5'

export const COVERS = [
  'radial-gradient(circle at 40% 75%, #FFE3BF 0, #7A8CE0 45%, #1B2550 100%)',
  'radial-gradient(circle at 30% 30%, #C9D6FF 0, #5C78D6 55%, #1E2A5C 100%)',
  'linear-gradient(170deg, #FFF1DC 0%, #8FA6F0 55%, #2B3A78 100%)',
  'linear-gradient(200deg, #3A4B8E 0%, #9FB6FF 60%, #E8F1FF 100%)',
  'radial-gradient(circle at 60% 25%, #FFFFFF 0, #A8C0FF 25%, #2B3A78 85%)',
  'radial-gradient(circle at 70% 65%, #FFF4D6 0, #6F86D6 40%, #18224E 100%)',
  'radial-gradient(circle at 35% 40%, #FFF1DC 0, #7FC4C0 40%, #22465C 100%)',
  'radial-gradient(circle at 35% 40%, #FFF1DC 0, #7FC4C0 40%, #22465C 100%)',
] as const

export function gradientOf(n: number): string {
  const i = ((Math.trunc(n) % COVERS.length) + COVERS.length) % COVERS.length
  return `var(--cover-${i + 1}, ${COVERS[i]})`
}
/** 圖還沒讀到時先看得到漸層。size 是要顯示多大，只拿差不多大小的圖。 */
export function coverOf({ cover, pic }: { cover: number; pic?: string }, size = 48): string {
  const back = gradientOf(cover)
  return pic ? `url("${sized(pic, size).replace(/["\\\n]/g, encodeURIComponent)}") center / cover, ${back}` : back
}
/** 網易雲的圖片可以指定大小。 */
export function sized(pic: string, size: number): string {
  const px = Math.min(800, Math.ceil(size / 50) * 100)
  return /\.music\.126\.net\//.test(pic) ? `${pic.split('?')[0]}?param=${px}y${px}` : pic
}
export const seedOf = (id: string): number => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COVERS.length

const KEY = '3go8&$8*3*3h0k(2)2'
/** 搜尋結果只有圖片編號，網址要自己算出來。 */
export function picUrl(picId: string | number | undefined): string | undefined {
  const id = String(picId ?? '')
  if (!/^\d{5,}$/.test(id)) return undefined
  const mixed = Uint8Array.from(id, (c, i) => c.charCodeAt(0) ^ KEY.charCodeAt(i % KEY.length))
  const name = btoa(String.fromCharCode(...md5(mixed))).replace(/\//g, '_').replace(/\+/g, '-')
  return `https://p3.music.126.net/${name}/${id}.jpg`
}
