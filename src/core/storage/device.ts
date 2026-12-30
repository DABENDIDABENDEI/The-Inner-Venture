// 只屬於這台裝置的東西（自動備份的檔案、資料夾的授權）。放在另一個資料庫：不會進備份，還原時也不會動到。
let connection: Promise<IDBDatabase> | undefined

function openDevice(): Promise<IDBDatabase> {
  return connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('baby-device', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('items')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => { db.close(); connection = undefined }
      db.onclose = () => { connection = undefined }
      resolve(db)
    }
  }).catch((err) => { connection = undefined; throw err })
}

/** 等整筆交易寫完才算成功；空間不足是在最後才知道的。 */
async function run<T>(mode: IDBTransactionMode, ask: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDevice()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('items', mode)
    const req = ask(tx.objectStore('items'))
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error ?? new Error('Write aborted'))
  })
}

export const readDevice = <T>(key: string): Promise<T | undefined> => run('readonly', (s) => s.get(key) as IDBRequest<T | undefined>)
export const writeDevice = async (key: string, value: unknown): Promise<void> => { await run('readwrite', (s) => s.put(value, key)) }
export const removeDevice = (key: string): Promise<undefined> => run('readwrite', (s) => s.delete(key))
export const clearDevice = (): Promise<undefined> => run('readwrite', (s) => s.clear())
export const deviceKeys = async (prefix: string): Promise<string[]> => (await run('readonly', (s) => s.getAllKeys())).map(String).filter((k) => k.startsWith(prefix))
