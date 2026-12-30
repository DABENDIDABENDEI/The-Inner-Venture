// 假的 GitHub：把 blob、tree、commit、分支真的存起來，檢查自動備份用。只做用得到的那幾個 API，行為照官方文件。
import { createHash } from 'node:crypto'

const sha1 = (type, data) => createHash('sha1').update(`${type} ${data.length}\0`).update(data).digest('hex')

/** state 可以改：private、push、token、empty（剛建好、什麼都沒有）、down（連不上）。asked 是收到的請求。 */
export function fakeGithub({ repo = 'me/phone', token = 'github_pat_test' } = {}) {
  const state = { repo, token, private: true, push: true, empty: false, down: false, refs: {}, objects: new Map(), asked: [], beforePatch: undefined }
  const put = (type, data, value) => {
    const sha = sha1(type, data)
    state.objects.set(sha, { type, value })
    return sha
  }
  const putTree = (entries) => {
    const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : 1))
    return put('tree', Buffer.from(JSON.stringify(sorted)), sorted)
  }
  const get = (sha, type) => { const x = state.objects.get(sha); return x?.type === type ? x.value : undefined }
  /** 一棵樹攤平成「路徑 → 項目」。 */
  const flat = (sha, prefix = '') => get(sha, 'tree').flatMap((x) => (x.type === 'tree' ? [{ ...x, path: prefix + x.path }, ...flat(x.sha, `${prefix}${x.path}/`)] : [{ ...x, path: prefix + x.path }]))
  /** 路徑有斜線的項目變成一層一層的樹。 */
  const nest = (entries) => {
    const here = new Map()
    const below = new Map()
    for (const x of entries) {
      const [first, ...rest] = x.path.split('/')
      if (!rest.length) here.set(first, { ...x, path: first })
      else below.set(first, [...(below.get(first) ?? []), { ...x, path: rest.join('/') }])
    }
    for (const [path, list] of below) here.set(path, { path, mode: '040000', type: 'tree', sha: nest(list) })
    return putTree(here.values())
  }
  const no = (status, message) => ({ status, body: { message } })

  function answer(method, path, body) {
    if (path === '') return { status: 200, body: { private: state.private, permissions: { push: state.push } } }
    if (state.empty && path.startsWith('/git/')) return no(409, 'Git Repository is empty.')
    if (method === 'PUT' && path === '/contents/README.md') { state.empty = false; return { status: 201, body: {} } }
    if (method !== 'GET' && !state.push) return no(403, 'Resource not accessible by personal access token')
    const [, kind, rest = ''] = /^\/git\/(blobs|trees|commits|refs?)\/?(.*)$/.exec(path) ?? []
    if (kind === 'blobs' && method === 'POST') {
      const data = Buffer.from(body.content, body.encoding)
      return { status: 201, body: { sha: put('blob', data, data) } }
    }
    if (kind === 'blobs') { const data = get(rest, 'blob'); return data ? { status: 200, raw: data } : no(404, 'Not Found') }
    if (kind === 'trees' && method === 'POST') {
      const base = body.base_tree ? flat(body.base_tree).filter((x) => x.type === 'blob') : []
      const added = []
      for (const x of body.tree) {
        if (!x.sha && !x.content) return no(422, 'tree.content is missing')
        const sha = x.sha ?? put('blob', Buffer.from(x.content), Buffer.from(x.content))
        const object = state.objects.get(sha)
        if (object?.type !== x.type) return no(422, 'tree.sha is not a valid object')
        added.push({ path: x.path, mode: x.mode, type: x.type, sha, ...(x.type === 'blob' ? { size: object.value.length } : {}) })
      }
      const names = new Set(added.map((x) => x.path))
      return { status: 201, body: { sha: nest([...base.filter((x) => !names.has(x.path)), ...added]) } }
    }
    if (kind === 'trees') {
      const [sha, query] = rest.split('?')
      const found = get(sha, 'tree')
      return found ? { status: 200, body: { sha, tree: query ? flat(sha) : found, truncated: false } } : no(404, 'Not Found')
    }
    if (kind === 'commits' && method === 'POST') {
      if (!get(body.tree, 'tree')) return no(422, 'Tree SHA does not exist')
      const value = { tree: { sha: body.tree }, parents: body.parents, message: body.message, n: state.objects.size }
      return { status: 201, body: { sha: put('commit', Buffer.from(JSON.stringify(value)), value) } }
    }
    if (kind === 'commits') { const found = get(rest, 'commit'); return found ? { status: 200, body: { sha: rest, ...found } } : no(404, 'Not Found') }
    if (kind === 'ref') { const sha = state.refs[rest]; return sha ? { status: 200, body: { object: { sha } } } : no(404, 'Not Found') }
    if (kind === 'refs' && method === 'POST') {
      const name = body.ref.replace(/^refs\//, '')
      if (state.refs[name]) return no(422, 'Reference already exists')
      state.refs[name] = body.sha
      return { status: 201, body: {} }
    }
    if (kind === 'refs' && method === 'PATCH') {
      if (!state.refs[rest]) return no(422, 'Reference does not exist')
      if (!body.force) return no(422, 'Update is not a fast forward')
      state.refs[rest] = body.sha
      return { status: 200, body: {} }
    }
    return no(404, 'Not Found')
  }

  function handle(method, url, authorization, body) {
    const { pathname, search } = new URL(url)
    state.asked.push({ method, url, body })
    if (authorization !== `Bearer ${state.token}`) return no(401, 'Bad credentials')
    if (pathname !== `/repos/${state.repo}` && !pathname.startsWith(`/repos/${state.repo}/`)) return no(404, 'Not Found')
    return answer(method, pathname.slice(`/repos/${state.repo}`.length) + search, body)
  }
  /** 分支上現在有哪些檔案。 */
  const files = (branch = 'baby-backup') => { const sha = state.refs[`heads/${branch}`]; return sha ? flat(get(sha, 'commit').tree.sha).filter((x) => x.type === 'blob') : [] }
  const read = (path) => { const x = files().find((f) => f.path === path); return x && get(x.sha, 'blob') }
  /** 直接在分支上放東西，當作別的裝置或使用者自己放的。 */
  const seed = (branch, entries) => {
    const tree = nest(entries.map(({ path, text }) => ({ path, mode: '100644', type: 'blob', sha: put('blob', Buffer.from(text), Buffer.from(text)), size: Buffer.byteLength(text) })))
    state.refs[`heads/${branch}`] = answer('POST', '/git/commits', { tree, parents: [], message: 'seed' }).body.sha
  }
  return { state, handle, files, read, seed }
}

/** 接到 Playwright 的頁面上。 */
export async function useFakeGithub(page, hub) {
  await page.route('https://api.github.com/**', async (route) => {
    const req = route.request()
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization', 'access-control-allow-methods': '*' }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    if (hub.state.down) return route.abort()
    const { status, body, raw } = hub.handle(req.method(), req.url(), req.headers().authorization, req.postDataJSON())
    return route.fulfill({ status, headers, contentType: raw ? 'application/octet-stream' : 'application/json', body: raw ?? JSON.stringify(body) })
  })
}
