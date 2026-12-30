// 表情包存在哪：一組一列。內建那組只存開關，圖和名稱在 stickers/ 和語言檔。
import { shallowRef } from 'vue'
import { i18n } from '@/core/i18n'
import { collection, newId, readSetting, writeSetting } from '@/core/storage'
import { ART_KEYS } from '../stickers'

/** art：內建的圖；imageId：上傳的圖；url：網路上的圖。三個只會有一個。 */
export interface Sticker { id: string; name: string; art?: string; imageId?: string; url?: string }
/** ai：角色也可以用。hidden：不放進聊天的表情面板。 */
export interface StickerPack { id: string; name: string; ai: boolean; hidden?: boolean; items: Sticker[] }

export const BUILT_IN = 'built-in'
export const MINE = 'mine'
/** 這兩組一直都在，不能刪。 */
export const FIXED = [BUILT_IN, MINE]
const SEED: StickerPack[] = FIXED.map((id) => ({ id, name: '', ai: true, items: [] }))
const table = collection<StickerPack>('chat_stickers', SEED, (pack) => pack.items.map((x) => x.imageId))

const builtIn = (): Sticker[] => ART_KEYS.map((art) => ({ id: art, art, name: i18n.global.t(`chat.sticker.art.${art}`) }))
export const packName = (pack: StickerPack): string => pack.name || i18n.global.t(`chat.sticker.${pack.id === BUILT_IN ? 'builtIn' : 'mine'}`)

/** 現在有的每一組。聊天、面板和管理畫面看的是同一份。 */
export const packs = shallowRef<StickerPack[]>([])
export async function loadPacks(): Promise<StickerPack[]> {
  const rows = await table.list()
  packs.value = rows.map((p) => (p.id === BUILT_IN ? { ...p, items: builtIn() } : p))
  return packs.value
}
/** 改一組。內建那組的內容不寫進資料庫。 */
export async function changePack(id: string, run: (pack: StickerPack) => void): Promise<void> {
  await table.update((rows) => {
    const pack = rows.find((p) => p.id === id)
    if (pack) run(pack)
  })
  await loadPacks()
}
export async function addPack(pack: StickerPack): Promise<void> {
  await table.update((rows) => { rows.push(pack) })
  await loadPacks()
}
export async function removePack(id: string): Promise<void> {
  if (FIXED.includes(id)) return
  await table.update((rows) => { rows.splice(0, rows.length, ...rows.filter((p) => p.id !== id)) })
  await loadPacks()
}
/** 聊天裡的圖收進「我的表情」；已經有了就不重複放。 */
export async function keepSticker({ name, imageId, url }: Omit<Sticker, 'id'>): Promise<boolean> {
  const had = (await loadPacks()).some((p) => p.items.some((x) => (imageId ? x.imageId === imageId : x.url === url)))
  if (!had) await changePack(MINE, (p) => { p.items.unshift({ id: newId(), name, ...(imageId ? { imageId } : { url }) }) })
  return !had
}
/** 換到另一組。 */
export async function moveSticker(from: string, to: string, id: string): Promise<void> {
  await table.update((rows) => {
    const [a, b] = [from, to].map((x) => rows.find((p) => p.id === x))
    const at = a?.items.findIndex((x) => x.id === id) ?? -1
    if (a && b && at >= 0) b.items.push(...a.items.splice(at, 1))
  })
  await loadPacks()
}

const RECENT = 'chat.stickers.recent'
const MOST = 16
const recentIds = shallowRef<string[]>(readSetting<string[]>(RECENT, []))
/** 最近用過的，新的在前。刪掉的不列。 */
export const recentStickers = (): Sticker[] => {
  const all = new Map(packs.value.flatMap((p) => p.items).map((x) => [x.id, x]))
  return recentIds.value.flatMap((id) => all.get(id) ?? [])
}
export function markUsed({ id }: Sticker): void {
  recentIds.value = [id, ...recentIds.value.filter((x) => x !== id)].slice(0, MOST)
  writeSetting(RECENT, recentIds.value)
}
