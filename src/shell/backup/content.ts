// 備份的內容：把每個功能存的資料和圖片收進一個 zip，還有讀回來。
// 有哪些表看功能 manifest 的 tables；一張表可以分成好幾份存（例如每段聊天一份：chat_messages:<對話>）。
import { installed } from '@/core/feature'
import { allSettings, contentKeys, findImages, readImage, readRows, replaceAllSettings, replaceContent } from '@/core/storage'
import { BACKUP_FORMAT, BackupError, parseOldBackup, restoreSettings, splitSettings, type Secrets, type Settings } from './backupFile'
import { isZip, openZip, writeZip, ZipError, type OpenZip, type ZipFile } from './zip'

interface SavedTable { version: number; rows: number }
export interface Manifest {
  app: 'baby'
  format: number
  createdAt: number
  secrets: boolean
  tables: Record<string, SavedTable>
  /** 圖片和音樂檔的編號 → 檔案類型。 */
  images: Record<string, string>
}
/** 每份資料有幾列。 */
export type Counts = Record<string, number>

export const baseName = (key: string): string => key.split(':')[0]
const tableOf = (key: string) => installed.value.flatMap((f) => f.tables ?? []).find((x) => x.name === baseName(key))
const tableFile = (key: string): string => `tables/${key.split(':').map(encodeURIComponent).join('/')}.jsonl`
const imageFile = (id: string, type: string): string => `media/${id}.${/^(?:image|audio)\/(\w+)/.exec(type)?.[1] ?? 'bin'}`
const text = (value: string): Blob => new Blob([value])
const json = (value: unknown): Blob => text(JSON.stringify(value, null, 2))

/** 現在這台裝置上有什麼。沒改過的範例不算。 */
export async function currentCounts(): Promise<Counts> {
  const keys = (await contentKeys()).tables.filter((k) => tableOf(k)?.backup !== false)
  return Object.fromEntries(await Promise.all(keys.map(async (k) => [k, (await readRows(k)).length] as const)))
}
export async function currentImages(): Promise<{ n: number; bytes: number }> {
  const { images } = await contentKeys()
  let bytes = 0
  for (const id of images) bytes += (await readImage(id))?.size ?? 0
  return { n: images.length, bytes }
}

export interface PackOptions { secrets: boolean; images: boolean; step?: (done: number, all: number) => void }
/** 備份裡的檔案，一個一個來。目錄最後才寫，沒有目錄就是沒做完的備份。 */
export async function* backupFiles({ secrets, images, step }: PackOptions, now: number): AsyncGenerator<ZipFile> {
  const split = splitSettings(allSettings())
  const keys = await contentKeys()
  const pictures = images ? keys.images : []
  const manifest: Manifest = { app: 'baby', format: BACKUP_FORMAT, createdAt: now, secrets, tables: {}, images: {} }
  yield { name: 'settings.json', data: json(split.settings) }
  if (secrets) yield { name: 'secrets.json', data: json(split.secrets) }
  for (const key of keys.tables) {
    const table = tableOf(key)
    if (table?.backup === false) continue
    const rows = await readRows(key)
    manifest.tables[key] = { version: table?.version ?? 1, rows: rows.length }
    yield { name: tableFile(key), data: text(rows.map((r) => JSON.stringify(r)).join('\n')) }
  }
  for (const [i, id] of pictures.entries()) {
    const blob = await readImage(id)
    step?.(i + 1, pictures.length)
    if (!blob) continue
    manifest.images[id] = blob.type
    yield { name: imageFile(id, blob.type), data: blob }
  }
  yield { name: 'manifest.json', data: json(manifest) }
}
export const packBackup = (options: PackOptions, now = Date.now()): Promise<Blob> => writeZip(backupFiles(options, now), new Date(now))

/** 內容的指紋：跟上次一樣就不用再備份。圖片換了編號就會換，不用讀圖片本身。 */
export async function fingerprint(): Promise<string> {
  const parts: string[] = []
  for await (const { name, data } of backupFiles({ secrets: false, images: false }, 0)) if (name !== 'manifest.json') parts.push(name, await data.text())
  parts.push(...(await contentKeys()).images.sort())
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts.join('\u0000'))))
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('')
}

export interface OpenBackup {
  createdAt: number
  secrets: boolean
  size: number
  counts: Counts
  images: number
  /** 換掉選到的部分，沒選的不動。 */
  restore: (picked: { settings: boolean; table: (key: string) => boolean }) => Promise<void>
}

/** 舊備份的列一版一版升上來。 */
function upgrade(key: string, rows: unknown[], from: number): unknown[] {
  const table = tableOf(key)
  let out = rows
  for (let v = from + 1; v <= (table?.version ?? from); v++) {
    const step = table?.migrate?.[v]
    if (step) out = out.map(step)
  }
  return out
}

async function openManifest(zip: OpenZip): Promise<{ manifest: Manifest; root: string }> {
  // 解開再自己壓回去的話，外面會多一層資料夾。
  const name = zip.names.filter((x) => /(^|\/)manifest\.json$/.test(x)).sort((a, b) => a.length - b.length)[0]
  if (!name) throw new BackupError('invalid')
  let manifest: Manifest
  try { manifest = JSON.parse(await (await zip.read(name)).text()) as Manifest } catch (err) { throw new BackupError(err instanceof ZipError ? 'broken' : 'invalid') }
  if (manifest?.app !== 'baby' || typeof manifest.format !== 'number' || !manifest.tables || !manifest.images) throw new BackupError('invalid')
  const newer = manifest.format > BACKUP_FORMAT || Object.entries(manifest.tables).some(([key, x]) => x.version > (tableOf(key)?.version ?? x.version))
  if (newer) throw new BackupError('newer')
  return { manifest, root: name.slice(0, -'manifest.json'.length) }
}

async function restoreZip(zip: OpenZip, manifest: Manifest, root: string, picked: Parameters<OpenBackup['restore']>[0]): Promise<void> {
  const file = (name: string): Promise<Blob> => zip.read(root + name)
  const parse = async <T>(name: string): Promise<T> => JSON.parse(await (await file(name)).text()) as T
  // 全部先讀好、檢查過才開始換，壞掉的備份不會只換到一半。
  const settings = await parse<Settings>('settings.json')
  const secrets = manifest.secrets ? await parse<Secrets>('secrets.json') : {}
  const rows = new Map<string, unknown[]>()
  for (const [key, saved] of Object.entries(manifest.tables)) {
    if (!picked.table(key)) continue
    const lines = (await (await file(tableFile(key))).text()).split('\n').filter(Boolean)
    if (lines.length !== saved.rows) throw new BackupError('broken')
    rows.set(key, upgrade(key, lines.map((line) => JSON.parse(line) as unknown), saved.version))
  }
  const images = new Map<string, Blob>()
  for (const id of findImages([...rows.values()], new Set(Object.keys(manifest.images)))) {
    images.set(id, (await file(imageFile(id, manifest.images[id]))).slice(0, undefined, manifest.images[id]))
  }
  const now = allSettings()
  await replaceContent({ drop: picked.table, rows, images, settings: now })
  if (picked.settings) replaceAllSettings(restoreSettings(now, settings, secrets))
}

export async function openBackup(file: Blob): Promise<OpenBackup> {
  if (!await isZip(file)) {
    const old = parseOldBackup(await file.text())
    return {
      createdAt: old.createdAt, secrets: old.secrets, size: file.size, counts: {}, images: 0,
      async restore() {
        const now = allSettings()
        await replaceContent({ drop: () => false, rows: new Map(), images: new Map(), settings: now })
        replaceAllSettings(restoreSettings(now, old.settings))
      },
    }
  }
  let zip: OpenZip
  try { zip = await openZip(file) } catch { throw new BackupError('broken') }
  const { manifest, root } = await openManifest(zip)
  return {
    createdAt: manifest.createdAt, secrets: manifest.secrets, size: file.size, images: Object.keys(manifest.images).length,
    counts: Object.fromEntries(Object.entries(manifest.tables).map(([key, x]) => [key, x.rows])),
    async restore(picked) {
      try { await restoreZip(zip, manifest, root, picked) } catch (err) {
        throw err instanceof ZipError || err instanceof SyntaxError ? new BackupError('broken') : err
      }
    },
  }
}
