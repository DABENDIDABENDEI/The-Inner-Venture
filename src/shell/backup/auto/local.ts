// 本機：存在這個瀏覽器裡，用來救回誤刪或還原錯的內容。清除瀏覽器資料時會一起不見。
import { deviceKeys, readDevice, removeDevice, writeDevice } from '@/core/storage'
import { writeZip } from '../zip'
import { deviceId, deviceName } from './thisDevice'
import { newestFirst, PlaceError, stale, type Place, type Saved } from './types'

export const LOCAL_KEEP = 3
const PREFIX = 'backup/'

async function list(): Promise<Saved[]> {
  const device = deviceName(deviceId())
  const keys = await deviceKeys(PREFIX)
  return newestFirst(await Promise.all(keys.map(async (id) => ({ id, place: 'local' as const, at: Number(id.slice(PREFIX.length)), size: (await readDevice<Blob>(id))?.size ?? 0, device, mine: true }))))
}

export const local: Place = {
  async save(files, at) {
    await writeDevice(PREFIX + at, await writeZip(files, new Date(at)))
    for (const { id } of stale(await list(), LOCAL_KEEP)) await removeDevice(id)
  },
  list,
  async open(id) {
    const file = await readDevice<Blob>(id)
    if (!file) throw new PlaceError('gone')
    return file
  },
  async remove(id) { await removeDevice(id) },
}
