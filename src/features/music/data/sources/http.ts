// 向音源要資料。出錯時分清楚是哪一種，畫面才說得出該怎麼辦。錯誤裡不帶網址和內容，登入資訊才不會跟著進錯誤記錄。
import { MusicError } from '../../types'

const TIMEOUT = 15_000
const PAUSE = 800

export interface AskOptions {
  form?: Record<string, string>
  timeout?: number
  /** 伺服器忙不過來時總共試幾次。它的 503 可能沒帶 CORS 標頭，瀏覽器只會說連不上，所以兩種都算。 */
  tries?: number
  /** 不用等了。 */
  signal?: AbortSignal
}
async function reach(url: string, { form, timeout = TIMEOUT, tries = 1, signal }: AskOptions): Promise<Response> {
  const until = (): AbortSignal => (signal && AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(timeout)]) : AbortSignal.timeout(timeout))
  for (let left = tries - 1; ; left--) {
    let res: Response | undefined
    try {
      res = await fetch(url, { ...(form ? { method: 'POST', body: new URLSearchParams(form) } : {}), signal: until() })
    } catch (err) {
      // 逾時和不用等了的不再試。
      if (navigator.onLine === false || left <= 0 || !(err instanceof TypeError)) throw new MusicError(navigator.onLine === false ? 'offline' : 'server')
    }
    if (res && (res.status < 500 || left <= 0)) return res
    await new Promise((done) => setTimeout(done, PAUSE * (tries - left)))
    if (signal?.aborted) throw new MusicError('server')
  }
}

export async function askJson<T>(url: string, options: AskOptions = {}): Promise<T> {
  const res = await reach(url, options)
  if (res.status === 429) throw new MusicError('limit')
  let body: T
  try { body = await res.json() as T } catch { throw new MusicError(res.ok ? 'data' : 'server') }
  // NeteaseCloudMusicApi 把網易雲的錯誤碼也當成 HTTP 狀態回來，內容裡才有原因。
  if (!res.ok && typeof (body as { code?: unknown } | null)?.code !== 'number') throw new MusicError('server')
  return body
}
