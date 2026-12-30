// 跟 GitHub 說話：位址、授權和錯誤的意思。令牌只放在標頭，不會出現在網址或錯誤訊息裡。
import { readSetting, writeSetting } from '@/core/storage'
import { PlaceError } from './types'

export interface GithubSetting { repo: string; token: string }
const NONE: GithubSetting = { repo: '', token: '' }
export const readGithub = (): GithubSetting => readSetting('backup.github', NONE)
export const writeGithub = (value: GithubSetting | undefined): void => writeSetting('backup.github', value ?? NONE)

/** 「名字/倉庫」或整個網址都可以。 */
export function parseRepo(text: string): string | undefined {
  const m = /^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?(?:\/.*)?$/.exec(text.trim())
  return m ? `${m[1]}/${m[2]}` : undefined
}

function meaning(status: number, headers: Headers, text: string): PlaceError {
  if (status === 401) return new PlaceError('auth')
  if (status === 429 || headers.get('x-ratelimit-remaining') === '0' || /rate limit/i.test(text)) return new PlaceError('limit')
  if (status === 403) return new PlaceError('readonly')
  if (status === 404) return new PlaceError('gone')
  return new PlaceError('failed', `GitHub ${status}`)
}
export class GithubEmpty extends Error {}

export interface GithubCall { method?: string; body?: unknown; raw?: boolean; missing?: boolean }
/** missing：找不到時回 undefined，不算錯。倉庫裡什麼都沒有時丟出 GithubEmpty。 */
export async function github(setting: GithubSetting, path: string, options: GithubCall & { raw: true }): Promise<Blob>
export async function github<T>(setting: GithubSetting, path: string, options: GithubCall & { missing: true }): Promise<T | undefined>
export async function github<T>(setting: GithubSetting, path: string, options?: GithubCall): Promise<T>
export async function github<T>({ repo, token }: GithubSetting, path: string, { method = 'GET', body, raw, missing }: GithubCall = {}): Promise<T | Blob | undefined> {
  let res: Response
  try {
    res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      method, body: body === undefined ? undefined : JSON.stringify(body),
      // GitHub 的回答可以存一分鐘，不關掉會讀到上一次的內容。
      cache: 'no-store',
      headers: { authorization: `Bearer ${token}`, accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    })
  } catch { throw new PlaceError('offline') }
  if (res.ok) return raw ? res.blob() : await res.json() as T
  if (res.status === 404 && missing) return undefined
  const text = await res.text().catch(() => '')
  if (res.status === 409 && /empty/i.test(text)) throw new GithubEmpty()
  throw meaning(res.status, res.headers, text)
}

/** 倉庫要存在、是私人的、可以寫入，才會把內容放上去。每次備份前都重看一次，公開之後就不再上傳。 */
export async function checkRepo(setting: GithubSetting): Promise<void> {
  const repo = await github<{ private: boolean; permissions?: { push?: boolean } }>(setting, '')
  if (!repo.private) throw new PlaceError('public')
  if (repo.permissions && !repo.permissions.push) throw new PlaceError('readonly')
}
