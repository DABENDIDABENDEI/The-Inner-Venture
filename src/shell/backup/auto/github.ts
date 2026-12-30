// GitHub 私人倉庫：換手機、清除瀏覽器資料後都還拿得回來，兩台裝置也能互相接著用。
// 全部放在專用的分支，每台裝置一個資料夾、每份備份一個資料夾：<裝置>/<時間>/…
// 分支只留最新的樣子，不累積歷史：清掉的舊備份才會真的空出倉庫的空間。使用者其他的分支都不動。
import { writeZip } from '../zip'
import { checkRepo, github, GithubEmpty, readGithub, type GithubSetting } from './githubApi'
import { download, mediaIn, readTree, upload, writeTree, type Entry } from './githubTree'
import { DEVICE, deviceId, deviceName } from './thisDevice'
import { newestFirst, PlaceError, stale, type Place, type Saved } from './types'

export const GITHUB_KEEP = 5
export const BRANCH = 'baby-backup'
/** 這個檔在，才是我們建的分支；同名但不是我們的就不碰。 */
const MARK = 'baby.json'
const TRIES = 3
const DIR = { mode: '040000', type: 'tree' } as const

export const stampOf = (at: number): string => `${new Date(at).toISOString().slice(0, 16).replace(':', '-')}Z`
export const readStamp = (name: string): number => (/^\d{4}-\d\d-\d\dT\d\d-\d\dZ$/.test(name) ? Date.parse(`${name.slice(0, 13)}:${name.slice(14)}`) : NaN)
const setting = (): GithubSetting => {
  const s = readGithub()
  if (!s.repo || !s.token) throw new PlaceError('auth')
  return s
}

/** 分支現在在哪一個 commit；還沒有分支時是 undefined。 */
const headOf = async (s: GithubSetting): Promise<string | undefined> => (await github<{ object: { sha: string } }>(s, `/git/ref/heads/${BRANCH}`, { missing: true }))?.object.sha
interface Head { commit?: string; tree?: string; root: Entry[] }
async function readHead(s: GithubSetting): Promise<Head> {
  const commit = await headOf(s)
  if (!commit) return { root: [] }
  const { sha: tree } = (await github<{ tree: { sha: string } }>(s, `/git/commits/${commit}`)).tree
  const root = (await readTree(s, tree)).tree
  if (!root.some((x) => x.path === MARK)) throw new PlaceError('branch')
  return { commit, tree, root }
}
/** 剛建好的倉庫什麼都沒有，要先放一個檔才能用。 */
async function prepare(s: GithubSetting): Promise<Head> {
  await checkRepo(s)
  try { return await readHead(s) } catch (err) {
    if (!(err instanceof GithubEmpty)) throw err
    await github(s, '/contents/README.md', { method: 'PUT', body: { message: 'baby', content: btoa('# baby\n') } })
    return { root: [] }
  }
}

/** 換掉一台裝置的備份清單，其他裝置的照舊。中間有別台裝置更新過就從新的樣子重來。 */
async function publish(s: GithubSetting, device: string, change: (backups: Entry[]) => { path: string; sha: string }[]): Promise<void> {
  for (let i = 0; i < TRIES; i++) {
    const head = await readHead(s)
    const mine = head.root.find((x) => x.path === device)
    const backups = change(mine ? (await readTree(s, mine.sha)).tree : []).map(({ path, sha }) => ({ ...DIR, path, sha }))
    const root = [
      ...head.root.filter((x) => x.path !== device && x.path !== MARK).map(({ path, mode, type, sha }) => ({ path, mode, type, sha })),
      { path: MARK, mode: '100644', type: 'blob', content: '{ "app": "baby", "format": 1 }\n' },
      ...(backups.length ? [{ ...DIR, path: device, sha: await writeTree(s, backups) }] : []),
    ]
    const { sha } = await github<{ sha: string }>(s, '/git/commits', { method: 'POST', body: { message: 'Backup', tree: await writeTree(s, root), parents: [] } })
    if (await headOf(s) !== head.commit) continue
    if (head.commit) await github(s, `/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha, force: true } })
    else await github(s, '/git/refs', { method: 'POST', body: { ref: `refs/heads/${BRANCH}`, sha } })
    return
  }
  throw new PlaceError('failed', 'branch keeps moving')
}

/** 全部檔案，依「裝置/時間」分好。 */
async function everything(s: GithubSetting): Promise<Map<string, Entry[]>> {
  const { tree } = await readHead(s).catch((err): Head => { if (err instanceof GithubEmpty) return { root: [] }; throw err })
  const found = new Map<string, Entry[]>()
  if (!tree) return found
  for (const x of (await readTree(s, tree, true)).tree) {
    const m = /^([^/]+)\/([^/]+)\/(.+)$/.exec(x.path)
    if (x.type !== 'blob' || !m || !DEVICE.test(m[1]) || !readStamp(m[2])) continue
    const id = `${m[1]}/${m[2]}`
    found.set(id, [...(found.get(id) ?? []), { ...x, path: m[3] }])
  }
  return found
}

async function list(): Promise<Saved[]> {
  const me = deviceId()
  return newestFirst([...await everything(setting())].map(([id, files]) => {
    const [device, stamp] = id.split('/')
    return { id, place: 'github', at: readStamp(stamp), size: files.reduce((n, x) => n + (x.size ?? 0), 0), device: deviceName(device), mine: device === me }
  }))
}

export const githubPlace: Place = {
  async save(files, at) {
    const s = setting()
    const head = await prepare(s)
    const have = head.tree ? mediaIn((await readTree(s, head.tree, true)).tree) : new Map<string, string>()
    const sha = await upload(s, files, have)
    const path = stampOf(at)
    await publish(s, deviceId(), (backups) => {
      const all = [...backups.filter((x) => x.path !== path), { path, sha }].map((x) => ({ ...x, at: readStamp(x.path) }))
      const old = new Set(stale(all.filter((x) => x.at), GITHUB_KEEP))
      return all.filter((x) => !old.has(x))
    })
  },
  list,
  async open(id) {
    const s = setting()
    const files = (await everything(s)).get(id)
    if (!files) throw new PlaceError('gone')
    return writeZip(download(s, files))
  },
  async remove(id) {
    const [device, stamp] = id.split('/')
    await publish(setting(), device, (backups) => backups.filter((x) => x.path !== stamp))
  },
}

/** 按「連接」時先試：找得到、是私人的、可以寫入、分支沒有被別的東西用掉。 */
export async function tryGithub(s: GithubSetting): Promise<void> {
  await checkRepo(s)
  await readHead(s).catch((err) => { if (!(err instanceof GithubEmpty)) throw err })
}
