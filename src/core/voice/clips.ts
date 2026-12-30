// 線上服務做好的聲音存在這台裝置：同一句再聽一次不用再花錢。不進備份，超過上限就丟最舊的。
import { deviceKeys, readDevice, removeDevice, writeDevice } from '@/core/storage'

const PREFIX = 'voice:'
const MOST = 200
interface Clip { blob: Blob; at: number }

function hash(text: string): string {
  let [a, b] = [0x811c9dc5, 0x1000193]
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619)
    b = Math.imul(b ^ text.charCodeAt(i), 2246822519)
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}${text.length.toString(36)}`
}

async function trim(): Promise<void> {
  const keys = await deviceKeys(PREFIX)
  if (keys.length <= MOST) return
  const old = await Promise.all(keys.map(async (key) => ({ key, at: (await readDevice<Clip>(key))?.at ?? 0 })))
  await Promise.all(old.sort((a, b) => a.at - b.at).slice(0, keys.length - MOST * 0.8).map(({ key }) => removeDevice(key)))
}
/** 同一句正在做時，等那一份。 */
const making = new Map<string, Promise<Blob>>()

export async function clip(id: string, make: () => Promise<Blob>): Promise<Blob> {
  const key = PREFIX + hash(id)
  const kept = await readDevice<Clip>(key).catch(() => undefined)
  if (kept?.blob) return kept.blob
  const now = making.get(key) ?? make().finally(() => making.delete(key))
  making.set(key, now)
  const blob = await now
  void writeDevice(key, { blob, at: Date.now() } satisfies Clip).then(trim).catch((err) => console.warn('[voice] keep failed', err))
  return blob
}
export const clearClips = async (): Promise<void> => { await Promise.all((await deviceKeys(PREFIX)).map(removeDevice)) }
