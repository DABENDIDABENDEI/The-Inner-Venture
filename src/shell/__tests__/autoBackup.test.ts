import { beforeEach, describe, expect, it, vi } from 'vitest'
import { writeSetting } from '@/core/storage'
import { fakeGithub } from '../../../scripts/fake-github.mjs'
import { autoFileName, readFileName } from '../backup/auto/folder'
import { BRANCH, GITHUB_KEEP, githubPlace, readStamp, stampOf, tryGithub } from '../backup/auto/github'
import { parseRepo, writeGithub } from '../backup/auto/githubApi'
import { fromBase64, toBase64 } from '../backup/auto/githubTree'
import { newerElsewhere } from '../backup/auto/schedule'
import { isDue } from '../backup/auto/state'
import { deviceName, kindOf } from '../backup/auto/thisDevice'
import { problemOf, stale, type Saved } from '../backup/auto/types'
import { openZip, type ZipFile } from '../backup/zip'

const DAY = 86_400_000
const AT = Date.UTC(2026, 11, 30, 6, 14)
const TOKEN = 'github_pat_test'
const ID = 'a'.repeat(32)

let hub: ReturnType<typeof fakeGithub>
beforeEach(() => {
  localStorage.clear()
  hub = fakeGithub()
  writeGithub({ repo: 'me/phone', token: TOKEN })
  writeSetting('backup.device', 'iPhone-aaaaaa')
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (hub.state.down) throw new TypeError('Failed to fetch')
    const { status, body, raw } = hub.handle(init.method ?? 'GET', url, (init.headers as Record<string, string>).authorization, init.body ? JSON.parse(init.body as string) : undefined)
    // Node 的 Response 給的 Blob 和 jsdom 的不是同一種，換成 jsdom 的。
    return Object.assign(new Response(raw ? undefined : JSON.stringify(body), { status }), { blob: async () => new Blob([Uint8Array.from(raw ?? [])]) })
  })
})

const big = new Uint8Array(1_500_000).map((_, i) => i % 251)
const picture = (n = 1000) => new Uint8Array(n).map((_, i) => (i * 7) % 256)
async function* files(note = '你好', image = picture()): AsyncGenerator<ZipFile> {
  yield { name: 'settings.json', data: new Blob(['{}']) }
  yield { name: 'tables/chat_messages/him.jsonl', data: new Blob([note]) }
  yield { name: 'tables/empty.jsonl', data: new Blob([]) }
  yield { name: `media/${ID}.png`, data: new Blob([image]) }
  yield { name: `media/${'b'.repeat(32)}.mpeg`, data: new Blob([big]) }
  yield { name: 'manifest.json', data: new Blob(['{"app":"baby"}']) }
}
const save = (at = AT, note?: string) => githubPlace.save(files(note), at)
const problem = (run: Promise<unknown>) => run.then(() => 'ok', problemOf)

describe('GitHub 備份', () => {
  it('存上去、列出來、拿回來一模一樣', async () => {
    await save()
    const [one, ...rest] = await githubPlace.list()
    expect(rest).toEqual([])
    expect(one).toMatchObject({ at: AT, device: 'iPhone', mine: true, place: 'github' })
    const zip = await openZip(await githubPlace.open(one.id))
    expect(await (await zip.read('tables/chat_messages/him.jsonl')).text()).toBe('你好')
    expect((await (await zip.read('tables/empty.jsonl')).text()).trim()).toBe('')
    expect(new Uint8Array(await (await zip.read(`media/${ID}.png`)).arrayBuffer())).toEqual(picture())
    expect(new Uint8Array(await (await zip.read(`media/${'b'.repeat(32)}.mpeg`)).arrayBuffer())).toEqual(big)
    expect(zip.names).toHaveLength(6)
  })
  it('圖片只傳一次，之後沿用', async () => {
    await save()
    hub.state.asked.length = 0
    await save(AT + DAY, '第二天')
    const sent = JSON.stringify(hub.state.asked.map((x) => x.body))
    expect(hub.state.asked.filter((x) => x.url.endsWith('/git/blobs'))).toEqual([])
    expect(sent).toContain('第二天')
    expect(sent.length).toBeLessThan(5000)
    expect(hub.files().filter((x) => x.path.includes('media/'))).toHaveLength(4)
  })
  it('只留最近幾份，別台裝置的不動', async () => {
    hub.seed(BRANCH, [{ path: 'baby.json', text: '{}' }, { path: `Android-bbbbbb/${stampOf(AT - 9 * DAY)}/manifest.json`, text: '{}' }])
    for (let i = 0; i < GITHUB_KEEP + 2; i++) await save(AT + i * DAY)
    const list = await githubPlace.list()
    expect(list.filter((x) => x.mine).map((x) => x.at)).toEqual([6, 5, 4, 3, 2].map((i) => AT + i * DAY))
    expect(list.filter((x) => !x.mine)).toMatchObject([{ device: 'Android', at: AT - 9 * DAY }])
  })
  it('不累積歷史，其他分支不碰', async () => {
    hub.seed('main', [{ path: 'mine.txt', text: '我的檔案' }])
    const main = hub.state.refs['heads/main']
    await save()
    await save(AT + DAY)
    expect(hub.state.refs['heads/main']).toBe(main)
    expect(hub.state.asked.filter((x) => x.url.endsWith('/git/commits') && x.method === 'POST').every((x) => (x.body as { parents: string[] }).parents.length === 0)).toBe(true)
  })
  it('刪除一份，可以刪別台裝置的', async () => {
    hub.seed(BRANCH, [{ path: 'baby.json', text: '{}' }, { path: `Android-bbbbbb/${stampOf(AT)}/manifest.json`, text: '{}' }])
    await save(AT + DAY)
    const other = (await githubPlace.list()).find((x) => !x.mine)!
    await githubPlace.remove(other.id)
    expect((await githubPlace.list()).map((x) => x.mine)).toEqual([true])
  })
  it('剛建好的空倉庫也可以', async () => {
    hub.state.empty = true
    expect(await githubPlace.list()).toEqual([])
    hub.state.empty = true
    await tryGithub({ repo: 'me/phone', token: TOKEN })
    await save()
    expect(await githubPlace.list()).toHaveLength(1)
  })
  it('兩台同時備份，兩份都在', async () => {
    await save()
    const before = hub.state.refs[`heads/${BRANCH}`]
    const real = hub.handle
    let moved = false
    // 這台做好 commit、還沒換分支的時候，另一台先換掉了。
    hub.handle = (...args) => {
      const out = real(...args)
      if (!moved && args[0] === 'POST' && args[1].endsWith('/git/commits')) {
        moved = true
        const kept = hub.files().map(({ path }) => ({ path, text: String(hub.read(path)) }))
        hub.seed(BRANCH, [...kept, { path: `Android-bbbbbb/${stampOf(AT)}/manifest.json`, text: '{}' }])
      }
      return out
    }
    await save(AT + DAY)
    expect(hub.state.refs[`heads/${BRANCH}`]).not.toBe(before)
    expect((await githubPlace.list()).map((x) => `${x.device} ${(x.at - AT) / DAY}`).sort()).toEqual(['Android 0', 'iPhone 0', 'iPhone 1'])
  })
})

describe('不能備份的時候', () => {
  it('公開的倉庫不上傳任何內容', async () => {
    hub.state.private = false
    expect(await problem(save())).toBe('public')
    expect(await problem(tryGithub({ repo: 'me/phone', token: TOKEN }))).toBe('public')
    expect(hub.state.asked.every((x) => x.method === 'GET')).toBe(true)
  })
  it.each([
    ['auth', () => { hub.state.token = 'other' }], ['readonly', () => { hub.state.push = false }], ['offline', () => { hub.state.down = true }],
    ['gone', () => { hub.state.repo = 'me/other' }], ['branch', () => { hub.seed(BRANCH, [{ path: '我的檔案.txt', text: 'x' }]) }],
  ])('分得出原因：%s', async (want, setup) => {
    setup()
    expect(await problem(save())).toBe(want)
  })
  it('上傳到一半少了檔案就不算成功，之前的備份還在', async () => {
    await save()
    const real = hub.handle
    hub.handle = (...args) => {
      const out = real(...args)
      if (/trees\/.+recursive/.test(args[1]) && out.body?.tree) out.body.tree = out.body.tree.filter((x: { path: string }) => !x.path.startsWith('tables/'))
      return out
    }
    expect(await problem(save(AT + DAY))).toBe('failed')
    hub.handle = real
    expect((await githubPlace.list()).map((x) => x.at)).toEqual([AT])
  })
  it('令牌只在標頭，不在網址和錯誤訊息', async () => {
    await save()
    expect(JSON.stringify(hub.state.asked)).not.toContain(TOKEN)
    hub.state.token = 'other'
    expect(String(await save().catch((err) => err))).not.toContain(TOKEN)
  })
})

describe('小工具', () => {
  it('倉庫可以貼網址', () => {
    expect(['me/phone', ' https://github.com/me/my.phone.git ', 'github.com/me/phone/tree/main', 'https://github.com/me/phone/'].map(parseRepo)).toEqual(['me/phone', 'me/my.phone', 'me/phone', 'me/phone'])
    expect(['phone', '', 'https://github.com/me'].map(parseRepo)).toEqual([undefined, undefined, undefined])
  })
  it('時間和檔名來回一樣', () => {
    expect(readStamp(stampOf(AT))).toBe(AT)
    expect(readStamp('notes')).toBeNaN()
    const at = new Date(2026, 0, 2, 3, 4).getTime()
    expect(readFileName(autoFileName('Mac-0a1b2c', at))).toEqual({ device: 'Mac-0a1b2c', at })
    expect(['baby-backup-20260102-0304.zip', 'baby-auto-x.zip', 'photo.zip'].map(readFileName)).toEqual([undefined, undefined, undefined])
  })
  it('base64 來回一樣', async () => {
    for (const n of [0, 1, 2, 3, 0x6000, 0x6001, 100_000]) expect(fromBase64(await toBase64(new Blob([picture(n)])))).toEqual(picture(n))
  })
  it('認得裝置', () => {
    expect([kindOf('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0)'), kindOf('Mozilla/5.0 (Macintosh)', 5), kindOf('Mozilla/5.0 (Macintosh)'), kindOf('Linux; Android 16'), kindOf('?')]).toEqual(['iPhone', 'iPad', 'Mac', 'Android', 'Web'])
    expect(deviceName('iPhone-aaaaaa')).toBe('iPhone')
  })
  it('只清掉最舊的', () => { expect(stale([{ at: 3 }, { at: 1 }, { at: 2 }], 2)).toEqual([{ at: 1 }]) })
})

describe('什麼時候備份', () => {
  const at = new Date(2026, 5, 10, 23, 0).getTime()
  const mark = { at, print: '', saved: at }
  it('看日期，不看滿不滿 24 小時', () => {
    expect(isDue(undefined, 1, at)).toBe(true)
    expect(isDue(mark, 1, new Date(2026, 5, 10, 23, 50).getTime())).toBe(false)
    expect(isDue(mark, 1, new Date(2026, 5, 11, 7).getTime())).toBe(true)
    expect(isDue(mark, 3, new Date(2026, 5, 12, 7).getTime())).toBe(false)
    expect(isDue(mark, 3, new Date(2026, 5, 13, 7).getTime())).toBe(true)
  })
  it('失敗後隔一小時再試', () => {
    const now = at + 2 * DAY
    expect(isDue({ ...mark, failedAt: now - 60_000 }, 1, now)).toBe(false)
    expect(isDue({ ...mark, failedAt: now - 3_700_000 }, 1, now)).toBe(true)
  })
  it('別台裝置有更新的才提醒，同一份只提醒一次', () => {
    const list = [{ at, mine: false }, { at: at - DAY, mine: true }] as Saved[]
    expect(newerElsewhere(list, at - DAY, 0)).toBe(list[0])
    expect(newerElsewhere(list, at + DAY, 0)).toBeUndefined()
    expect(newerElsewhere(list, at - DAY, at)).toBeUndefined()
    expect(newerElsewhere(list.slice(1), 0, 0)).toBeUndefined()
  })
})
