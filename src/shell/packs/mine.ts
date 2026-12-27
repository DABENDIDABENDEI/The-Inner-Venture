// 使用者自己做的美化包。資料存在 my_packs 表，圖片存在同一個資料庫；顏色變成一段樣式掛在頁面上，用法和內建的一樣（data-look）。
import { reactive, shallowRef, watchEffect } from 'vue'
import { collection, newId, readImage } from '@/core/storage'
import type { IconName } from '@/ui'
import { BASE_PACK, PAPERS, artOf, artUrl, iconName, isMine, lineIcon, packArts, type ArtId, type MyPackId, type PackId } from './packs'
import { PALETTE_KEYS, darkOf, isHex, paletteVars, type Palette } from './palette'

/** 每個 App 的圖示：一張內建的圖（ArtId），或自己上傳的 'img/<圖片編號>'。鍵和內建圖檔的名稱一樣（chat、settings）。 */
export type PackIcons = Record<string, ArtId>
export interface MyPack {
  id: MyPackId
  name: string
  light: Palette
  /** 沒有就從淺色的算。 */
  dark?: Palette
  icons: PackIcons
  /** 桌布照片的圖片編號；只放一張時，淺色和深色都用它。 */
  photo: { day?: string; night?: string }
  /** 照片上蓋多濃的背景色，0～90（%）。 */
  veil: number
}
export const VEIL = 60
const IMG = 'img/'
export const imageIcon = (id: string): ArtId => IMG + id
const imagesOf = (p: MyPack): string[] => [...Object.values(p.icons).filter((v) => v.startsWith(IMG)).map((v) => v.slice(IMG.length)), p.photo.day ?? '', p.photo.night ?? ''].filter(Boolean)

const table = collection<MyPack>('my_packs', [], imagesOf)
export const myPacks = shallowRef<MyPack[]>([])
export const myPack = (id: unknown): MyPack | undefined => myPacks.value.find((p) => p.id === id)
export const newPackId = (): MyPackId => `my-${newId()}`
/** 刪掉的、別台裝置才有的，當成純色。 */
export const known = (id: PackId): PackId => (isMine(id) && !myPack(id) ? BASE_PACK : id)

/** 已經讀好、可以直接顯示的圖片。 */
const pictures = reactive(new Map<string, string>())
export async function showImage(id: string): Promise<void> {
  if (pictures.has(id)) return
  const blob = await readImage(id)
  if (blob && !pictures.has(id)) pictures.set(id, URL.createObjectURL(blob))
}
export const pictureUrl = (id: string | undefined): string => (id ? pictures.get(id) ?? '' : '')
/** 沒有人用的圖片放掉。 */
export function forgetImages(): void {
  const used = new Set(myPacks.value.flatMap(imagesOf))
  for (const [id, url] of pictures) {
    if (used.has(id)) continue
    URL.revokeObjectURL(url)
    pictures.delete(id)
  }
}

const valid = (p: Palette | undefined): p is Palette => !!p && PALETTE_KEYS.every((k) => isHex(p[k]))
/** 開啟時讀一次。正在用的那幾套（inUse）等圖片讀好才算完成，畫面不會先閃一下別的圖示；其他的慢慢讀。 */
export async function loadMyPacks(inUse: PackId[]): Promise<void> {
  myPacks.value = (await table.list()).filter((p) => isMine(p.id) && valid(p.light))
  const show = (list: MyPack[]) => Promise.all(list.flatMap(imagesOf).map(showImage))
  await show(myPacks.value.filter((p) => inUse.includes(p.id)))
  void show(myPacks.value).catch((err) => console.warn('[packs] images failed', err))
}
export async function savePack(pack: MyPack): Promise<void> {
  const row = JSON.parse(JSON.stringify(pack)) as MyPack
  await table.update((rows) => {
    const at = rows.findIndex((r) => r.id === row.id)
    if (at < 0) rows.push(row)
    else rows[at] = row
  })
  myPacks.value = myPack(row.id) ? myPacks.value.map((p) => (p.id === row.id ? row : p)) : [...myPacks.value, row]
  await Promise.all(imagesOf(row).map(showImage))
  forgetImages()
}
export async function removePack(id: MyPackId): Promise<void> {
  await table.update((rows) => {
    const at = rows.findIndex((r) => r.id === id)
    if (at >= 0) rows.splice(at, 1)
  })
  myPacks.value = myPacks.value.filter((p) => p.id !== id)
  forgetImages()
}

export const darkPalette = (p: Pick<MyPack, 'light' | 'dark'>): Palette => (valid(p.dark) ? p.dark : darkOf(p.light))
const decls = (p: Palette): string => Object.entries(paletteVars(p)).map(([k, v]) => `${k}: ${v};`).join(' ')
/** 這一包的樣式。選擇器和 plain.css 同樣輕重、排在後面，所以蓋得過去。 */
export function packCss(p: MyPack): string {
  const look = `[data-look='${p.id}']`
  const veil = `--paper-veil: ${Math.min(90, Math.max(0, Number(p.veil) || 0)) / 100};`
  const rule = (pre: string, c: Palette): string => `${pre}${look}, ${pre}${look} [data-screen][data-feature] { ${decls(c)} ${veil} }`
  return `${rule('', p.light)}\n${rule("[data-theme='dark'] ", darkPalette(p))}`
}
export function mountMyPacks(doc: Document = document): void {
  const el = doc.createElement('style')
  el.id = 'baby-my-packs'
  doc.head.appendChild(el)
  watchEffect(() => { el.textContent = `@layer tokens {\n${myPacks.value.map(packCss).join('\n')}\n}` })
}

export interface PackIcon { art: string; line: IconName | ''; img: string }
export function iconFrom(id: ArtId = ''): PackIcon {
  if (id.startsWith(IMG)) return { art: '', line: '', img: pictureUrl(id.slice(IMG.length)) }
  return { art: artUrl(id), line: lineIcon(id), img: '' }
}
/** 桌面鍵在某一套裡的圖示；那一套沒有就全是空的，改用 App 自己的線條圖示。 */
export const iconIn = (pack: PackId, key: string): PackIcon => (isMine(pack) ? iconFrom(myPack(pack)?.icons[iconName(key)]) : { art: artOf(pack, key), line: '', img: '' })
/** 有自己的圖示，才有「只換圖示」可以選。 */
export const hasIcons = (pack: PackId): boolean => (isMine(pack) ? Object.keys(myPack(pack)?.icons ?? {}).length > 0 : packArts(pack).length > 0)
/** 這一套自己帶的桌布照片；內建的都沒有。 */
export function photoIn(pack: PackId, dark: boolean): string {
  const { day, night } = myPack(pack)?.photo ?? {}
  return pictureUrl(dark ? night ?? day : day ?? night)
}
/** 每一套的底色，給要同時畫淺色和深色的預覽用。 */
export function paperOf(pack: PackId): { day: string; night: string } {
  if (!isMine(pack)) return PAPERS[pack]
  const mine = myPack(pack)
  return mine ? { day: mine.light.paper, night: darkPalette(mine).paper } : PAPERS[BASE_PACK]
}
