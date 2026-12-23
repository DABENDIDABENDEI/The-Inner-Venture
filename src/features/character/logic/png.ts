// PNG 圖片裡夾帶的文字區塊（tEXt／zTXt／iTXt）。角色卡就是把 JSON 用 base64 放在裡面。
const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]
const latin = new TextDecoder('latin1')
const utf8 = new TextDecoder()

export const isPng = (bytes: Uint8Array): boolean => SIGNATURE.every((n, i) => bytes[i] === n)

interface Chunk { type: string; data: Uint8Array; raw: Uint8Array }
function chunks(bytes: Uint8Array): Chunk[] {
  if (!isPng(bytes)) throw new Error('Not a PNG')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const out: Chunk[] = []
  let at = 8
  while (at + 12 <= bytes.length) {
    const size = view.getUint32(at)
    const end = at + 12 + size
    if (end > bytes.length) break
    out.push({ type: latin.decode(bytes.subarray(at + 4, at + 8)), data: bytes.subarray(at + 8, at + 8 + size), raw: bytes.subarray(at, end) })
    at = end
  }
  return out
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data.slice()]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function readText({ type, data }: Chunk): Promise<[string, string] | undefined> {
  const end = data.indexOf(0)
  if (end < 0) return
  const key = latin.decode(data.subarray(0, end)).toLowerCase()
  if (type === 'tEXt') return [key, latin.decode(data.subarray(end + 1))]
  if (type === 'zTXt') return [key, latin.decode(await inflate(data.subarray(end + 2)))]
  // iTXt：壓縮旗標、壓縮方式、語言、翻譯後的關鍵字，然後才是內容。
  const language = data.indexOf(0, end + 3)
  const start = data.indexOf(0, language + 1) + 1
  const body = data.subarray(start)
  return [key, utf8.decode(data[end + 1] ? await inflate(body) : body)]
}

export async function readPngTexts(bytes: Uint8Array): Promise<Record<string, string>> {
  const found = await Promise.all(chunks(bytes).filter((c) => ['tEXt', 'zTXt', 'iTXt'].includes(c.type)).map(readText))
  return Object.fromEntries(found.filter((x): x is [string, string] => !!x))
}

let table: Uint32Array | undefined
function crc(bytes: Uint8Array): number {
  table ??= Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c
  })
  let c = 0xffffffff
  for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function textChunk(key: string, value: string): Uint8Array {
  const body = Uint8Array.from(`tEXt${key}\0${value}`, (c) => c.charCodeAt(0))
  const out = new Uint8Array(body.length + 8)
  const view = new DataView(out.buffer)
  view.setUint32(0, body.length - 4)
  out.set(body, 4)
  view.setUint32(body.length + 4, crc(body))
  return out
}

/** 內容只能是 ASCII（先轉成 base64）。同名的舊區塊會拿掉。 */
export function writePngTexts(bytes: Uint8Array, texts: Record<string, string>): Uint8Array<ArrayBuffer> {
  const kept = chunks(bytes).filter((c) => !(c.type === 'tEXt' && latin.decode(c.data.subarray(0, c.data.indexOf(0))) in texts))
  const end = kept.findIndex((c) => c.type === 'IEND')
  const added = Object.entries(texts).map(([k, v]) => textChunk(k, v))
  const parts = [Uint8Array.from(SIGNATURE), ...kept.slice(0, end).map((c) => c.raw), ...added, ...kept.slice(end).map((c) => c.raw)]
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}

export function toBase64(text: string): string {
  let out = ''
  for (const b of new TextEncoder().encode(text)) out += String.fromCharCode(b)
  return btoa(out)
}
export const fromBase64 = (text: string): string => utf8.decode(Uint8Array.from(atob(text.trim()), (c) => c.charCodeAt(0)))
