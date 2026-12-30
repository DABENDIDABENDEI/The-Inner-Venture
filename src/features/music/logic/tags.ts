// 從音樂檔讀出歌名、歌手、專輯、歌詞（ID3v2）。讀不到就看檔名。
export interface Tags { title?: string; artist?: string; album?: string; lyric?: string }
const FRAMES: Record<string, keyof Tags> = { TIT2: 'title', TPE1: 'artist', TALB: 'album', USLT: 'lyric' }
const ENCODINGS = ['gb18030', 'utf-16', 'utf-16be', 'utf-8']

/** 第一個位元組是編碼。標成 Latin-1 的中文歌其實多半是 GBK。 */
function decode(bytes: Uint8Array, encoding: number): string {
  return new TextDecoder(ENCODINGS[encoding] ?? 'utf-8').decode(bytes).replace(/^\uFEFF/, '').replace(/\0+$/, '')
}
/** 歌詞前面有三個字的語言和一段說明，跳過去。 */
function lyricText(body: Uint8Array): string {
  const wide = body[0] === 1 || body[0] === 2
  for (let i = 4; i < body.length - 1; i += wide ? 2 : 1) {
    if (body[i] === 0 && (!wide || body[i + 1] === 0)) return decode(body.subarray(i + (wide ? 2 : 1)), body[0])
  }
  return ''
}

export function readTags(bytes: Uint8Array): Tags {
  if (String.fromCharCode(...bytes.subarray(0, 3)) !== 'ID3' || bytes[3] < 3) return {}
  const seven = (at: number): number => (bytes[at] << 21) | (bytes[at + 1] << 14) | (bytes[at + 2] << 7) | bytes[at + 3]
  const eight = (at: number): number => ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0
  const sizeAt = bytes[3] === 4 ? seven : eight
  const end = Math.min(bytes.length, 10 + seven(6))
  const out: Tags = {}
  for (let at = 10 + (bytes[5] & 0x40 ? sizeAt(10) + (bytes[3] === 4 ? 0 : 4) : 0); at + 10 < end;) {
    const id = String.fromCharCode(...bytes.subarray(at, at + 4))
    const size = sizeAt(at + 4)
    if (!/^[A-Z0-9]{4}$/.test(id) || !size || at + 10 + size > end) break
    const field = FRAMES[id]
    const body = bytes.subarray(at + 10, at + 10 + size)
    if (field) out[field] = (field === 'lyric' ? lyricText(body) : decode(body.subarray(1), body[0])).trim() || undefined
    at += 10 + size
  }
  return out
}
/** 標籤通常在最前面；有的檔案把大封面放前面，所以多讀一點。 */
export const TAG_BYTES = 2 * 1024 * 1024

/** 「歌手 - 歌名.mp3」。 */
export function fromFileName(name: string): Tags {
  const base = name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim()
  const [artist, ...rest] = base.split(/\s+[-–—]\s+/)
  return rest.length ? { artist: artist.replace(/^\d{1,3}[.\s]+/, ''), title: rest.join(' - ') } : { title: base }
}
