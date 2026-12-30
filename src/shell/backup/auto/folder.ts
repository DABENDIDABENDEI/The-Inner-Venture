// 資料夾：電腦和 Android 的 Chrome 可以選一個資料夾，之後直接寫進去。選雲端硬碟同步的資料夾，其他裝置也能拿到。
// 只碰檔名是 baby-auto- 開頭的檔案；使用者自己下載的備份（baby-backup-）和其他檔案都不動。
import { readDevice, removeDevice, writeDevice } from '@/core/storage'
import { writeZip } from '../zip'
import { DEVICE, deviceId, deviceName } from './thisDevice'
import { newestFirst, PlaceError, stale, type Place, type Saved } from './types'

/** TypeScript 內建的型別還沒有這幾個。 */
interface FolderHandle extends FileSystemDirectoryHandle {
  queryPermission: (options: { mode: 'readwrite' }) => Promise<PermissionState>
  requestPermission: (options: { mode: 'readwrite' }) => Promise<PermissionState>
}
type Picker = (options: { id: string; mode: 'readwrite' }) => Promise<FolderHandle>
const picker = (): Picker | undefined => (window as { showDirectoryPicker?: Picker }).showDirectoryPicker

export const FOLDER_KEEP = 5
const KEY = 'folder'
const MODE = { mode: 'readwrite' } as const
const NAME = /^baby-auto-([A-Za-z]+-[0-9a-f]{6})-(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)\.zip$/

export const folderSupported = (): boolean => !!picker()
export const folderName = async (): Promise<string> => (await readDevice<FolderHandle>(KEY))?.name ?? ''

/** 選一個資料夾，回傳名稱；取消時是空的。要在使用者按下按鈕時呼叫。 */
export async function chooseFolder(): Promise<string> {
  try {
    const handle = await picker()!({ id: 'baby-backup', mode: 'readwrite' })
    await writeDevice(KEY, handle)
    return handle.name
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return ''
    throw err
  }
}
export async function forgetFolder(): Promise<void> { await removeDevice(KEY) }
/** 瀏覽器重開後可能要使用者再允許一次。要在使用者按下按鈕時呼叫。 */
export async function allowFolder(): Promise<boolean> {
  const handle = await readDevice<FolderHandle>(KEY)
  return !!handle && await handle.requestPermission(MODE) === 'granted'
}

async function folder(): Promise<FolderHandle> {
  const handle = await readDevice<FolderHandle>(KEY)
  if (!handle) throw new PlaceError('gone')
  if (await handle.queryPermission(MODE) !== 'granted') throw new PlaceError('permission')
  return handle
}

const pad = (n: number): string => String(n).padStart(2, '0')
export function autoFileName(device: string, at: number): string {
  const d = new Date(at)
  return `baby-auto-${device}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.zip`
}
export function readFileName(name: string): { device: string; at: number } | undefined {
  const m = NAME.exec(name)
  if (!m || !DEVICE.test(m[1])) return undefined
  const [y, mo, d, h, mi] = m.slice(2).map(Number)
  return { device: m[1], at: new Date(y, mo - 1, d, h, mi).getTime() }
}

async function list(): Promise<Saved[]> {
  const found: Saved[] = []
  const me = deviceId()
  for await (const entry of (await folder()).values()) {
    const info = entry.kind === 'file' ? readFileName(entry.name) : undefined
    if (info) found.push({ id: entry.name, place: 'folder', at: info.at, size: (await (entry as FileSystemFileHandle).getFile()).size, device: deviceName(info.device), mine: info.device === me })
  }
  return newestFirst(found)
}

export const folderPlace: Place = {
  async save(files, at) {
    const dir = await folder()
    const zip = await writeZip(files, new Date(at))
    const out = await (await dir.getFileHandle(autoFileName(deviceId(), at), { create: true })).createWritable()
    try {
      await out.write(zip)
      await out.close()
    } catch (err) {
      await out.abort().catch(() => undefined)
      throw err
    }
    for (const { id } of stale((await list()).filter((x) => x.mine), FOLDER_KEEP)) await dir.removeEntry(id)
  },
  list,
  open: async (id) => (await (await folder()).getFileHandle(id)).getFile(),
  remove: async (id) => (await folder()).removeEntry(id),
}
