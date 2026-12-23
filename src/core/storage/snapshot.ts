// 整份內容讀出來、換掉、退回去（備份和還原用）。
// 換掉之前把現在的留在 undo/ 底下，都在同一筆交易裡：中途失敗就什麼都沒動到。
import { openDb, read, type StoredImage } from './records'

const IMAGE = 'image:'
const UNDO = 'undo/'
/** 退回用的那一份是什麼時候留的，還有當時的設定。 */
const UNDO_INFO = 'undo'
interface UndoInfo { at: number; settings: Record<string, unknown> }

const isUndo = (key: string): boolean => key === UNDO_INFO || key.startsWith(UNDO)
const isImage = (key: string): boolean => key.startsWith(IMAGE)
const ask = <T>(req: IDBRequest<T>): Promise<T> => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error)
})
const keysOf = async (store: IDBObjectStore): Promise<string[]> => (await ask(store.getAllKeys())).map(String)

async function change(run: (store: IDBObjectStore) => Promise<void>): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('records', 'readwrite')
    let failed: unknown
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? failed ?? new Error('Write aborted'))
    run(tx.objectStore('records')).catch((err) => {
      failed = err
      try { tx.abort() } catch { /* 已經中止了 */ }
    })
  })
}

/** 使用者自己的內容：有哪些表（沒改過的範例不會存，所以不在裡面）、哪些圖片。 */
export async function contentKeys(): Promise<{ tables: string[]; images: string[] }> {
  const keys = (await keysOf((await openDb()).transaction('records').objectStore('records'))).filter((k) => !isUndo(k))
  return { tables: keys.filter((k) => !isImage(k)), images: keys.filter(isImage).map((k) => k.slice(IMAGE.length)) }
}
export const readRows = async (key: string): Promise<unknown[]> => (await read<unknown[]>(key)) ?? []

/** 這些列提到了哪些圖片。圖片編號是很長的十六進位字，直接在文字裡找，不用知道每張表的欄位。 */
export function findImages(rows: unknown[], known: ReadonlySet<string>): Set<string> {
  return new Set((JSON.stringify(rows).match(/[0-9a-f]{32,}/g) ?? []).filter((id) => known.has(id)))
}

export interface Replacement {
  /** 現在的哪些表要拿掉。 */
  drop: (key: string) => boolean
  rows: Map<string, unknown[]>
  images: Map<string, Blob>
  /** 現在的設定，退回時一起還給你。 */
  settings: Record<string, unknown>
}

export function replaceContent({ drop, rows, images, settings }: Replacement): Promise<void> {
  return change(async (store) => {
    const keys = await keysOf(store)
    for (const key of keys.filter(isUndo)) store.delete(key)
    const tables = new Map<string, unknown[]>()
    const known = new Set(images.keys())
    for (const key of keys.filter((k) => !isUndo(k))) {
      const value: unknown = await ask(store.get(key))
      store.put(value, UNDO + key)
      if (isImage(key)) known.add(key.slice(IMAGE.length))
      else if (drop(key)) store.delete(key)
      else tables.set(key, value as unknown[])
    }
    store.put({ at: Date.now(), settings } satisfies UndoInfo, UNDO_INFO)
    for (const [key, list] of rows) {
      tables.set(key, list)
      store.put(list, key)
    }
    await recount(store, [...tables.values()], known, images)
  })
}

/** 重新數每張圖片被幾張表用到；沒人用的拿掉。 */
async function recount(store: IDBObjectStore, tables: unknown[][], known: Set<string>, images: Map<string, Blob>): Promise<void> {
  const refs = new Map<string, number>()
  for (const list of tables) for (const id of findImages(list, known)) refs.set(id, (refs.get(id) ?? 0) + 1)
  for (const id of known) {
    const n = refs.get(id)
    if (!n) {
      store.delete(IMAGE + id)
      continue
    }
    const blob = images.get(id) ?? ((await ask(store.get(IMAGE + id))) as StoredImage).blob
    store.put({ blob, refs: n } satisfies StoredImage, IMAGE + id)
  }
}

export const undoAt = async (): Promise<number> => (await read<UndoInfo>(UNDO_INFO))?.at ?? 0

/** 退回換掉之前的樣子，回傳當時的設定。 */
export async function rollBack(): Promise<Record<string, unknown>> {
  const info = await read<UndoInfo>(UNDO_INFO)
  if (!info) throw new Error('nothing to undo')
  await change(async (store) => {
    const keys = await keysOf(store)
    for (const key of keys.filter((k) => !isUndo(k))) store.delete(key)
    for (const key of keys.filter((k) => k.startsWith(UNDO))) {
      store.put(await ask(store.get(key)), key.slice(UNDO.length))
      store.delete(key)
    }
    store.delete(UNDO_INFO)
  })
  return info.settings
}

export const dropUndo = (): Promise<void> => change(async (store) => {
  for (const key of (await keysOf(store)).filter(isUndo)) store.delete(key)
})
