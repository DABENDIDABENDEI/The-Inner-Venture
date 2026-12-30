// 資料和圖片在同一筆交易提交。每張圖片按使用它的集合計數，避免清掉其他功能還在用的圖片。
export interface StoredImage { blob: Blob; refs: number }
const staged = new Map<string, Blob>()
let connection: Promise<IDBDatabase> | undefined

export function openDb(): Promise<IDBDatabase> {
  return connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('baby-content', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('records')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => { db.close(); connection = undefined }
      db.onclose = () => { connection = undefined }
      resolve(db)
    }
  }).catch((err) => { connection = undefined; throw err })
}

export async function read<T>(key: string): Promise<T | undefined> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const req = db.transaction('records').objectStore('records').get(key)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function write<T>(run: (store: IDBObjectStore, done: (value: T) => void) => void): Promise<T> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    let result: T
    const tx = db.transaction('records', 'readwrite')
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(tx.error ?? new Error('Write aborted'))
    run(tx.objectStore('records'), (value) => { result = value })
  })
}

/** 試著寫一筆再刪掉，看這個瀏覽器能不能保存資料。 */
export function tryWrite(): Promise<void> {
  return write((store) => {
    store.put(1, 'self-check')
    store.delete('self-check')
  })
}

export function clearContent(): Promise<void> {
  return write((store) => { store.clear() })
}

export function stageImage(id: string, blob: Blob): () => void {
  staged.set(id, blob)
  return () => { if (staged.get(id) === blob) staged.delete(id) }
}

export async function readImage(id: string): Promise<Blob | undefined> {
  return staged.get(id) ?? (await read<StoredImage>('image:' + id))?.blob
}

function changeRef(store: IDBObjectStore, id: string, delta: number, blob?: Blob): void {
  const key = 'image:' + id
  const req = store.get(key)
  req.onsuccess = () => {
    const old: StoredImage | undefined = req.result
    const refs = (old?.refs ?? 0) + delta
    if (refs <= 0) store.delete(key)
    else if (old || blob) store.put({ blob: old?.blob ?? blob, refs }, key)
    else store.transaction.abort()
  }
}

type ImageId = string | undefined
/** image：這一列用到哪些圖片（一張或好幾張）。 */
export function collection<T>(key: string, seed: T[], image: (row: T) => ImageId | ImageId[]) {
  const ids = (rows: T[]) => new Set(rows.flatMap(image).filter((id): id is string => !!id))
  return {
    async list(): Promise<T[]> {
      return (await read<T[]>(key)) ?? structuredClone(seed)
    },
    update<R>(mutate: (rows: T[]) => R): Promise<R> {
      const uploads = new Map(staged)
      return write((store, done) => {
        const req = store.get(key)
        req.onsuccess = () => {
          try {
            const rows: T[] = req.result ?? structuredClone(seed)
            const before = ids(rows)
            const result = mutate(rows)
            const after = ids(rows)
            for (const id of before) if (!after.has(id)) changeRef(store, id, -1)
            for (const id of after) if (!before.has(id)) changeRef(store, id, 1, uploads.get(id))
            store.put(rows, key)
            done(result)
          } catch {
            store.transaction.abort()
          }
        }
      })
    },
  }
}

export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16).padStart(8, '0')).join('')
}
