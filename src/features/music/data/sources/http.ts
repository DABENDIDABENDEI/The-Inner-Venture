// 向音源要資料。出錯時分清楚是哪一種，畫面才說得出該怎麼辦。錯誤裡不帶網址和內容，登入資訊才不會跟著進錯誤記錄。
import { MusicError } from '../../types'

const TIMEOUT = 15_000

export async function askJson<T>(url: string, form?: Record<string, string>): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, { ...(form ? { method: 'POST', body: new URLSearchParams(form) } : {}), signal: AbortSignal.timeout(TIMEOUT) })
  } catch { throw new MusicError(navigator.onLine === false ? 'offline' : 'server') }
  if (res.status === 429) throw new MusicError('limit')
  let body: T
  try { body = await res.json() as T } catch { throw new MusicError(res.ok ? 'data' : 'server') }
  // NeteaseCloudMusicApi 把網易雲的錯誤碼也當成 HTTP 狀態回來，內容裡才有原因。
  if (!res.ok && typeof (body as { code?: unknown } | null)?.code !== 'number') throw new MusicError('server')
  return body
}
