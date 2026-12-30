// 把一份備份放進 GitHub 的「樹」，還有讀回來。
// 小檔案直接寫在樹裡，一次請求放很多個（一張圖一次請求的話，圖片多時會被限制次數）；圖片因此存成 base64 文字（.b64）。
// 圖片的編號不會重複使用，已經在倉庫裡的就直接沿用，不重傳。
import type { ZipFile } from '../zip'
import { github, type GithubSetting } from './githubApi'
import { PlaceError } from './types'

export interface Entry { path: string; mode: string; type: string; sha: string; size?: number }
type NewEntry = Omit<Entry, 'sha' | 'size'> & ({ sha: string } | { content: string })
export interface Tree { sha: string; tree: Entry[]; truncated?: boolean }

const SMALL = 1024 * 1024
/** 一次請求最多放這麼多字。 */
const BATCH = 2 * SMALL
const B64 = '.b64'
const FILE = { mode: '100644', type: 'blob' } as const

export async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let out = ''
  for (let i = 0; i < bytes.length; i += 0x6000) out += btoa(String.fromCharCode(...bytes.subarray(i, i + 0x6000)))
  return out
}
export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const raw = atob(text)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

export const readTree = (setting: GithubSetting, sha: string, deep = false): Promise<Tree> => github<Tree>(setting, `/git/trees/${sha}${deep ? '?recursive=1' : ''}`)
export const writeTree = async (setting: GithubSetting, tree: NewEntry[], base?: string): Promise<string> => (await github<Tree>(setting, '/git/trees', { method: 'POST', body: { base_tree: base, tree } })).sha
const writeBlob = async (setting: GithubSetting, data: Blob): Promise<string> => (await github<{ sha: string }>(setting, '/git/blobs', { method: 'POST', body: { content: await toBase64(data), encoding: 'base64' } })).sha

const isMedia = (name: string): boolean => name.startsWith('media/')
/** 倉庫裡已經有的圖片：檔名和大小都一樣才算。 */
export function mediaIn(tree: Entry[]): Map<string, string> {
  return new Map(tree.filter((x) => x.type === 'blob').flatMap((x) => {
    const name = /(?:^|\/)(media\/[^/]+)$/.exec(x.path)?.[1]
    return name ? [[`${name}:${x.size}`, x.sha] as const] : []
  }))
}

async function place(setting: GithubSetting, { name, data }: ZipFile, have: Map<string, string>): Promise<{ entry: NewEntry; size: number }> {
  const small = data.size <= SMALL
  const path = isMedia(name) && small ? name + B64 : name
  const size = isMedia(name) && small ? Math.ceil(data.size / 3) * 4 : data.size
  const old = isMedia(name) ? have.get(`${path}:${size}`) : undefined
  if (old) return { entry: { path, ...FILE, sha: old }, size }
  if (!small) return { entry: { path, ...FILE, sha: await writeBlob(setting, data) }, size }
  // 空的檔案補一個換行，不送空的內容。
  const content = isMedia(name) ? await toBase64(data) : (await data.text()) || '\n'
  return { entry: { path, ...FILE, content }, size: size || 1 }
}

/** 上傳一份備份，回傳那棵樹的編號。傳完重讀一次清單，少了檔案或大小不對就不算成功。 */
export async function upload(setting: GithubSetting, files: AsyncIterable<ZipFile>, have: Map<string, string>): Promise<string> {
  const sizes = new Map<string, number>()
  let sha: string | undefined
  let batch: NewEntry[] = []
  let weight = 0
  const flush = async (): Promise<void> => {
    if (!batch.length) return
    sha = await writeTree(setting, batch, sha)
    batch = []
    weight = 0
  }
  for await (const file of files) {
    const { entry, size } = await place(setting, file, have)
    sizes.set(entry.path, size)
    batch.push(entry)
    weight += 'content' in entry ? entry.content.length : 100
    if (weight >= BATCH) await flush()
  }
  await flush()
  if (!sha) throw new PlaceError('failed', 'nothing to upload')
  const saved = new Map((await readTree(setting, sha, true)).tree.map((x) => [x.path, x.size]))
  for (const [path, size] of sizes) if (saved.get(path) !== size) throw new PlaceError('failed', 'incomplete upload')
  return sha
}

const TOGETHER = 6
/** 下載一份備份裡的檔案，一次抓幾個。 */
export async function* download(setting: GithubSetting, entries: Entry[]): AsyncGenerator<ZipFile> {
  for (let i = 0; i < entries.length; i += TOGETHER) {
    yield* await Promise.all(entries.slice(i, i + TOGETHER).map(async ({ path, sha }) => {
      const data = await github(setting, `/git/blobs/${sha}`, { raw: true })
      return path.endsWith(B64) ? { name: path.slice(0, -B64.length), data: new Blob([fromBase64(await data.text())]) } : { name: path, data }
    }))
  }
}
