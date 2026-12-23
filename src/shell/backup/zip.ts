// 小小的 zip：寫的時候只包起來不壓縮（圖片本來就壓過了），讀的時候要哪個檔才切那一段出來。
// 手機記憶體小，備份大的時候整包讀進來會讓瀏覽器直接重開，所以一次只碰一個檔。
export class ZipError extends Error {}

const LOCAL = 0x04034b50
const CENTRAL = 0x02014b50
const END = 0x06054b50
const UTF8 = 0x0800
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
export function crc32(data: Uint8Array): number {
  let c = 0xffffffff
  for (const b of data) c = TABLE[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const bytesOf = async (blob: Blob): Promise<Uint8Array<ArrayBuffer>> => new Uint8Array(await blob.arrayBuffer())

/** 照 [位元組數, 值] 一個接一個寫（小端序）。 */
function pack(fields: [2 | 4, number][]): Uint8Array<ArrayBuffer> {
  const view = new DataView(new ArrayBuffer(fields.reduce((n, [size]) => n + size, 0)))
  let at = 0
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(at, value, true)
    else view.setUint32(at, value, true)
    at += size
  }
  return new Uint8Array(view.buffer)
}
function dosTime(d: Date): [2 | 4, number][] {
  return [[2, (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)], [2, ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()]]
}

export interface ZipFile { name: string; data: Blob }

export async function writeZip(files: AsyncIterable<ZipFile> | Iterable<ZipFile>, now = new Date()): Promise<Blob> {
  const body: BlobPart[] = []
  const list: BlobPart[] = []
  let offset = 0
  let listSize = 0
  let count = 0
  for await (const { name, data } of files) {
    const label = new TextEncoder().encode(name)
    const shared: [2 | 4, number][] = [[2, 20], [2, UTF8], [2, 0], ...dosTime(now), [4, crc32(await bytesOf(data))], [4, data.size], [4, data.size], [2, label.length], [2, 0]]
    body.push(pack([[4, LOCAL], ...shared]), label, data)
    list.push(pack([[4, CENTRAL], [2, 20], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), label)
    offset += 30 + label.length + data.size
    listSize += 46 + label.length
    count++
  }
  if (count >= 0xffff || offset + listSize >= 0xffffffff) throw new ZipError('too big')
  return new Blob([...body, ...list, pack([[4, END], [2, 0], [2, 0], [2, count], [2, count], [4, listSize], [4, offset], [2, 0]])], { type: 'application/zip' })
}

interface Entry { method: number; crc: number; size: number; offset: number }
export interface OpenZip { names: string[]; read: (name: string) => Promise<Blob> }

export const isZip = async (file: Blob): Promise<boolean> => file.size > 4 && new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0, true) === LOCAL

async function readList(file: Blob): Promise<Map<string, Entry>> {
  const tail = await bytesOf(file.slice(Math.max(0, file.size - 22 - 0xffff)))
  const end = new DataView(tail.buffer)
  let at = tail.length - 22
  while (at >= 0 && end.getUint32(at, true) !== END) at--
  // 下載到一半的檔案沒有結尾。
  if (at < 0) throw new ZipError('no directory')
  const start = end.getUint32(at + 16, true)
  const list = await bytesOf(file.slice(start, start + end.getUint32(at + 12, true)))
  const view = new DataView(list.buffer)
  const entries = new Map<string, Entry>()
  for (let p = 0; p + 46 <= list.length;) {
    if (view.getUint32(p, true) !== CENTRAL) throw new ZipError('bad directory')
    const label = view.getUint16(p + 28, true)
    entries.set(new TextDecoder().decode(list.subarray(p + 46, p + 46 + label)), { method: view.getUint16(p + 10, true), crc: view.getUint32(p + 16, true), size: view.getUint32(p + 20, true), offset: view.getUint32(p + 42, true) })
    p += 46 + label + view.getUint16(p + 30, true) + view.getUint16(p + 32, true)
  }
  return entries
}

export async function openZip(file: Blob): Promise<OpenZip> {
  const entries = await readList(file)
  return {
    names: [...entries.keys()],
    async read(name) {
      const e = entries.get(name)
      if (!e) throw new ZipError(`missing ${name}`)
      const head = new DataView(await file.slice(e.offset, e.offset + 30).arrayBuffer())
      if (head.byteLength < 30 || head.getUint32(0, true) !== LOCAL) throw new ZipError(`bad header ${name}`)
      const start = e.offset + 30 + head.getUint16(26, true) + head.getUint16(28, true)
      const raw = file.slice(start, start + e.size)
      // 使用者自己解開再壓回去的檔案會是壓縮過的。
      const data = e.method === 0 ? await bytesOf(raw) : await bytesOf(await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob())
      if (crc32(data) !== e.crc) throw new ZipError(`damaged ${name}`)
      return new Blob([data])
    },
  }
}
