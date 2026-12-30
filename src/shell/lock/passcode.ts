// 鎖屏密碼：只存算過的結果，不存密碼本身；連續輸錯要等一會兒；忘記了可以申請移除，一天後生效。
// 這只防止別人直接打開 baby机，存在裝置裡的資料沒有加密。
import { hashOf } from '@/core/scenes'

export interface SavedCode { salt: string; hash: string; length: number; hint?: string }
export const LENGTHS = [4, 6] as const
const ROUNDS = 60_000
const HEX = (bytes: ArrayBuffer | Uint8Array): string => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')

/** 沒有 https 時瀏覽器不給 crypto.subtle，改用簡單的算法，前面加 s: 分開。 */
async function digest(code: string, salt: string): Promise<string> {
  if (!globalThis.crypto?.subtle) return `s:${hashOf(`${salt}/${code}`)}`
  const bytes = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', bytes.encode(code), 'PBKDF2', false, ['deriveBits'])
  return HEX(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes.encode(salt), iterations: ROUNDS }, key, 256))
}
export async function makeCode(code: string, hint = ''): Promise<SavedCode> {
  const salt = HEX(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await digest(code, salt), length: code.length, ...(hint.trim() ? { hint: hint.trim() } : {}) }
}
export const isRight = async (code: string, saved: SavedCode): Promise<boolean> => (await digest(code, saved.salt)) === saved.hash

/** 按一個鍵以後的內容。 */
export function pressKey(code: string, key: string, length: number): string {
  if (key === 'del') return code.slice(0, -1)
  return /^\d$/.test(key) && code.length < length ? code + key : code
}

export interface Tries { n: number; until: number }
const MINUTE = 60_000
/** 第幾次輸錯要等多久。前四次不用等。 */
export const waitAfter = (n: number): number => (n < 5 ? 0 : [0.5, 1, 5][n - 5] ?? 15) * MINUTE
/** 不用等的時候 until 是 0，畫面上的時鐘慢一點也不會誤以為要等。 */
export function missed({ n }: Tries, now = Date.now()): Tries {
  const wait = waitAfter(n + 1)
  return { n: n + 1, until: wait && now + wait }
}
/** 申請移除密碼以後要等的時間：夠你想起來，也讓別人拿到手機時不能馬上移除。 */
export const RESET_WAIT = 24 * 60 * MINUTE
