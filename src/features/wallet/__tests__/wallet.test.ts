// 錢包：紅包怎麼分、讀角色寫的標記、收下和退回兩邊都記帳、過期、晚點送到、零錢上限、重新生成時收回。
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { on, type AppEvents } from '@/core/events'
import { installFeatures } from '@/core/feature'
import { chat } from '../chat'
import feature from '../index'
import { dropped, readGift, readPay, saysYes } from '../logic/acts'
import { nudge, onDropped } from '../logic/background'
import { canTake, luckiest, readCents, split, waitingFor } from '../logic/deals'
import { earn, MOST } from '../logic/earn'
import { answer, check, hisSend, send, take, walletRepo } from '../logic/flow'
import { cleanAmount } from '../logic/amount'
import { slipNo } from '../logic/slip'
import { seenCents, stateOf } from '../logic/state'
import { VIEW } from '../logic/words'
import { readWrap, usualOf, wrapOf } from '../logic/wraps'
import { ALL, WRAPS, type Deal } from '../types'

const db = vi.hoisted(() => ({ tables: new Map<string, unknown[]>(), api: { value: true }, contact: undefined as unknown }))
vi.mock('@/core/ai', async (real) => ({ ...(await real<typeof import('@/core/ai')>()), aiReady: db.api }))
vi.mock('@/core/feature', async (real) => {
  const core = await real<typeof import('@/core/feature')>()
  return { ...core, loadRepo: async (id: string) => (id === 'chat' ? { getContact: async () => db.contact } : core.loadRepo(id)) }
})
vi.mock('@/core/identity', async (real) => ({ ...(await real<typeof import('@/core/identity')>()), listCharacters: async () => [{ id: 'c2', name: '小林', seed: 1 }, { id: 'c3', name: '阿棠', seed: 2 }], meFor: async () => ({ id: 'm', name: '小猫', nickname: '', bio: '', seed: 3 }) }))
vi.mock('@/core/storage', async (real) => ({
  ...(await real<typeof import('@/core/storage')>()),
  collection: (key: string, seed: unknown[]) => ({
    list: async () => structuredClone(db.tables.get(key) ?? seed),
    update: async (run: (rows: unknown[]) => unknown) => {
      const rows = structuredClone(db.tables.get(key) ?? seed)
      const out = run(rows)
      db.tables.set(key, rows)
      return out
    },
  }),
}))

const HOUR = 3_600_000
const ME = { chatId: 'x', characterId: 'c2', charName: '小林', userName: '小猫' }
const cents = async (who: string) => (await walletRepo()).balance(who)
const all = async () => (await walletRepo()).deals()
const act = (tag: string) => chat.actions!.find((a) => a.tag === tag)!
/** 收集發出的事件。 */
function heard<K extends keyof AppEvents>(name: K): AppEvents[K][] {
  const got: AppEvents[K][] = []
  on(name, (x) => got.push(x))
  return got
}
beforeAll(() => { document.body.innerHTML = ''; installFeatures([feature]) })
beforeEach(() => {
  vi.useRealTimers()
  dropped.clear()
  db.api.value = true
  db.contact = { members: undefined }
  db.tables.clear()
  db.tables.set('wallet_deals', [])
  db.tables.set('wallet_bills', [{ id: 'start', who: 'me', kind: 'start', cents: 100_000, at: 1 }])
})

describe('分紅包和金額', () => {
  it('拼手氣每份至少一分，加起來剛好', () => {
    for (const [total, parts] of [[5, 5], [100, 3], [131_400, 9]]) {
      const cuts = split(total, parts)
      expect(cuts).toHaveLength(parts)
      expect(Math.min(...cuts)).toBeGreaterThan(0)
      expect(cuts.reduce((a, b) => a + b, 0)).toBe(total)
    }
    expect(split(100, 3, true)).toEqual([34, 33, 33])
  })
  it('讀得懂各種金額寫法；0、沒有數字、太大的不算', () => {
    expect([readCents('¥5.20'), readCents('1,314'), readCents('5.2元'), readCents('0'), readCents('很多'), readCents('9999999')]).toEqual([520, 131_400, 520, undefined, undefined, undefined])
    expect([cleanAmount('12.345'), cleanAmount('.5'), cleanAmount('1，000'), cleanAmount('abc'), cleanAmount('5..2')]).toEqual(['12.34', '0.5', '1000', '', '5.'])
  })
  it('手氣最佳要領完才算，一樣多就沒有', () => {
    const d = { id: 'd', kind: 'red', from: 'me', to: ALL, chatId: 'x', cents: 10, note: '', parts: 2, at: 0, takes: [{ who: 'c2', cents: 3, at: 1 }, { who: 'c3', cents: 7, at: 5 }] } as Deal
    expect(luckiest(d, 2)).toBeUndefined()
    expect(luckiest(d, 9)).toBe('c3')
    expect(luckiest({ ...d, takes: d.takes.map((x) => ({ ...x, cents: 5 })) }, 9)).toBeUndefined()
  })
  it('轉帳單的單號每次都一樣', () => {
    const d = { id: 'abc', at: new Date(2027, 1, 3).getTime() }
    expect(slipNo(d)).toMatch(/^20270203 \d{4}$/)
    expect(slipNo(d)).toBe(slipNo({ ...d }))
  })
})

describe('讀角色寫的', () => {
  it('紅包和轉帳：順序不同、少寫種類也看得懂，沒有金額不算', () => {
    expect(readPay('红包｜5.20｜买糖吃')).toEqual({ kind: 'red', cents: 520, note: '买糖吃' })
    expect(readPay('转账|200元|晚饭')).toEqual({ kind: 'transfer', cents: 20_000, note: '晚饭' })
    expect(readPay('13.14｜一生一世')).toEqual({ kind: 'red', cents: 1314, note: '一生一世' })
    expect(readPay('红包｜给你')).toBeUndefined()
  })
  it('禮物：小卡可以不寫，最後的時間讀得出來才當成送達時間', () => {
    const now = new Date(2027, 0, 5, 10).getTime()
    expect(readGift('《围巾》｜天冷了', now)).toEqual({ name: '围巾', note: '天冷了' })
    expect(readGift('蛋糕｜生日快乐｜3小时后', now)).toEqual({ name: '蛋糕', note: '生日快乐', dueAt: now + 3 * HOUR })
    expect(readGift('  ')).toBeUndefined()
  })
})

describe('包裝', () => {
  it('寫在哪一段都讀得到，祝福語和小卡裡的字不會被當成包裝', () => {
    expect(readPay('红包｜5.20｜早安｜星空款')).toEqual({ kind: 'red', cents: 520, note: '早安', wrap: 'night' })
    expect(readPay('转账｜漫画款｜50')).toEqual({ kind: 'transfer', cents: 5000, note: '', wrap: 'comic' })
    expect(readPay('红包｜5.20｜今晚的星空很美')).toEqual({ kind: 'red', cents: 520, note: '今晚的星空很美' })
    const now = new Date(2027, 0, 5, 10).getTime()
    expect(readGift('星空灯｜送你星星｜3小时后｜包装：邮票', now)).toEqual({ name: '星空灯', note: '送你星星', dueAt: now + 3 * HOUR, wrap: 'stamp' })
    expect(readGift('漫画款｜给你', now)).toEqual({ name: '漫画款', note: '给你' })
    expect(['布偶款', '布偶款包装', '用星星款包装', '郵票款', '经典款', '星空'].map(readWrap)).toEqual(['cloth', 'cloth', 'star', 'stamp', undefined, undefined])
  })
  it('以前沒有包裝的用第一款；角色沒挑就用他固定的那款，挑了就照他的', async () => {
    expect([wrapOf({}), wrapOf(undefined), wrapOf({ wrap: 'gone' as never })]).toEqual(['cloth', 'cloth', 'cloth'])
    expect(new Set(Array.from({ length: 60 }, (_, i) => usualOf(`c${i}`))).size).toBe(WRAPS.length)
    const other = WRAPS.find((x) => x !== usualOf('c2'))!
    expect((await hisSend(ME, { kind: 'red', cents: 100, note: '' })).wrap).toBe(usualOf('c2'))
    expect((await hisSend(ME, { kind: 'red', cents: 100, note: '', wrap: other })).wrap).toBe(other)
  })
  it('你用的包裝他看得到', async () => {
    const card = await send(ME, { kind: 'red', to: 'c2', cents: 520, note: '早安', wrap: 'stamp' })
    expect(card.text).toContain('用了邮票款包装')
    expect(await chat.knows![0].build(ME)).toContain('用了邮票款包装')
  })
})
describe('標籤和看得到的金額', () => {
  const red = { id: 'd', kind: 'red', from: 'c2', to: 'me', chatId: 'x', cents: 100, note: '', takes: [], at: 0 } as Deal
  it('別人給你的紅包拆開前不寫金額', () => {
    expect([stateOf(red).key, seenCents(red)]).toEqual(['red.open', undefined])
    const got: Deal = { ...red, state: 'done', takes: [{ who: 'me', cents: 100, at: 1 }] }
    expect([stateOf(got), seenCents(got)]).toEqual([{ tone: 'ok', key: 'red.done' }, 100])
    expect(stateOf({ ...red, from: 'me', to: 'c2' }).key).toBe('red.wait')
    expect(stateOf({ ...red, state: 'late' })).toEqual({ tone: 'off', key: 'red.late' })
  })
  it('群紅包寫領了幾個，領完、沒搶到、搶到各不一樣', () => {
    const g: Deal = { ...red, from: 'me', to: ALL, parts: 2, state: 'done', takes: [{ who: 'c2', cents: 30, at: 1 }, { who: 'c3', cents: 70, at: 9 }] }
    expect(stateOf(g, 5)).toEqual({ tone: 'wait', key: 'red.some', args: { a: 1, b: 2 } })
    expect(stateOf(g, 10).key).toBe('red.empty')
    expect(stateOf({ ...g, from: 'c4' }, 10)).toEqual({ tone: 'off', key: 'red.empty' })
    expect(stateOf({ ...g, from: 'c4', takes: [{ who: 'me', cents: 30, at: 1 }, g.takes[1]] }, 5).key).toBe('red.done')
  })
  it('轉帳和請人付錢一直看得到多少', () => {
    expect([seenCents({ ...red, kind: 'transfer' }), seenCents({ ...red, kind: 'gift', ask: true }), seenCents({ ...red, kind: 'gift' })]).toEqual([100, 100, undefined])
    expect(stateOf({ ...red, kind: 'gift', from: 'me', to: 'c2', ask: true, state: 'back' })).toEqual({ tone: 'off', key: 'ask.back' })
  })
})

describe('收下還是退回', () => {
  it('開頭寫了收下就算，後面說不要不是退回', () => {
    expect(['收下', '收下，不要再发了', '领了', '买给你'].map(saysYes)).toEqual([true, true, true, true])
    expect(['退回', '不收', '还给你'].map(saysYes)).toEqual([false, false, false])
  })
})
describe('你發給他', () => {
  it('發出去先扣錢，他收下才進他的帳', async () => {
    const card = await send(ME, { kind: 'red', to: 'c2', cents: 520, note: '早安' })
    expect(await cents('me')).toBe(99_480)
    expect(card).toMatchObject({ note: '早安', icon: 'packet', view: { key: VIEW } })
    await act('take').run('收下', { ...ME, post: () => undefined })
    const [d] = await all()
    expect(d).toMatchObject({ state: 'done', takes: [{ who: 'c2', cents: 520 }] })
    expect((await (await walletRepo()).bills('c2'))[0]).toMatchObject({ kind: 'red', cents: 520, other: 'me' })
  })
  it('退回時錢回來，寫一行在他說話之前', async () => {
    await send(ME, { kind: 'transfer', to: 'c2', cents: 20_000, note: '' })
    const post = vi.fn()
    await act('take').run('不收，我请你', { ...ME, post })
    expect(post).toHaveBeenCalledWith({ first: true, event: expect.objectContaining({ kind: 'back', by: 'c2', to: 'me' }) })
    expect(await cents('me')).toBe(100_000)
    // 已經決定過的不會再動一次。
    await act('take').run('收下', { ...ME, post })
    expect(post).toHaveBeenCalledTimes(1)
  })
  it('沒有等他收的，就不教他寫收下', async () => {
    expect(await act('take').ready!(ME)).toBe(false)
    await send(ME, { kind: 'red', to: 'c2', cents: 100, note: '' })
    expect(await act('take').ready!(ME)).toBe(true)
  })
  it('請他買的：他答應了才付錢，東西是你的；沒提到時不替他答應', async () => {
    await send(ME, { kind: 'gift', to: 'c2', cents: 6600, note: '', item: { name: '相册', art: 'book' }, ask: true })
    expect(await cents('me')).toBe(100_000)
    for (let i = 0; i < 5; i++) await nudge('x')
    expect((await all())[0].state).toBeUndefined()
    await act('take').run('收下', { ...ME, post: () => undefined })
    expect((await all())[0].takes[0].who).toBe('me')
    expect((await (await walletRepo()).bills('c2'))[0].cents).toBe(-6600)
  })
  it('他一直沒提要不要收，回第三次話時收下；沒設 API 時馬上收', async () => {
    await send(ME, { kind: 'red', to: 'c2', cents: 100, note: '' })
    await nudge('x'); await nudge('x')
    expect((await all())[0].state).toBeUndefined()
    await nudge('x')
    expect((await all())[0].state).toBe('done')
    db.api.value = false
    await send(ME, { kind: 'red', to: 'c2', cents: 100, note: '' })
    await nudge('x')
    expect((await all()).every((d) => d.state === 'done')).toBe(true)
  })
  it('群紅包：成員各拿一份，每個人的帳都有', async () => {
    await send(ME, { kind: 'red', to: ALL, cents: 1000, note: '', parts: 2 }, ['c2', 'c3'])
    const [d] = await all()
    expect(d.takes.map((x) => x.who).sort()).toEqual(['c2', 'c3'])
    expect(d.takes.reduce((n, x) => n + x.cents, 0)).toBe(1000)
    for (const x of d.takes) expect((await (await walletRepo()).bills(x.who))[0].cents).toBe(x.cents)
  })
})

describe('他發給你', () => {
  it('他在群裡發的比人數還少時，不會分出負的', async () => {
    const made = await hisSend(ME, { kind: 'red', cents: 1, note: '' }, ['c2', 'c3', 'c4'])
    expect(made.takes.map((x) => x.cents)).toEqual([1])
    const more = await hisSend(ME, { kind: 'red', cents: 900, note: '' }, ['c2', 'c3', 'c4'])
    expect(more.takes).toHaveLength(2)
    expect(canTake(more, 'me')).toBe(true)
  })
  it('同一個還沒收的不會再發一次；收下後他會知道並回你', async () => {
    const post = vi.fn()
    const told = heard('chat:event')
    await act('pay').run('转账｜50｜奶茶', { ...ME, post })
    await act('pay').run('转账｜50｜奶茶', { ...ME, post })
    expect(post).toHaveBeenCalledTimes(1)
    expect(post.mock.calls[0][0].share).toMatchObject({ icon: 'swap', mark: '<pay>转账｜50.00｜奶茶</pay>' })
    const [d] = await all()
    expect(waitingFor(await all(), 'me')).toHaveLength(1)
    await answer(d.id, true)
    expect(await cents('me')).toBe(105_000)
    expect(told).toEqual([expect.objectContaining({ chatId: 'x', ask: true, event: expect.objectContaining({ kind: 'take', by: 'me', to: 'c2' }) })])
    expect(await take(d.id, 'me')).toBeUndefined()
  })
  it('卡片不寫禮物是什麼；三天內不送一樣的', async () => {
    const post = vi.fn()
    await act('gift').run('围巾｜天冷了', { ...ME, post })
    await act('gift').run('围巾｜天冷了', { ...ME, post })
    expect(post).toHaveBeenCalledTimes(1)
    const { share } = post.mock.calls[0][0]
    expect(share.title + (share.note ?? '')).not.toContain('围巾')
  })
  it('訂好晚點送到的：送到以前你看不到也不能收，時間到了才出現', async () => {
    const post = vi.fn()
    const told = heard('companion:tell')
    await act('gift').run('蛋糕｜生日快乐｜3小时后', { ...ME, post })
    expect(post).not.toHaveBeenCalled()
    const [d] = await all()
    expect(canTake(d, 'me')).toBe(false)
    expect(await act('gift').state!(ME)).toContain('蛋糕')
    await check(d.dueAt! - 1)
    expect(told).toHaveLength(0)
    await check(d.dueAt!)
    await check(d.dueAt! + 1)
    expect(told).toEqual([expect.objectContaining({ characterId: 'c2', share: expect.objectContaining({ view: { key: VIEW, ref: d.id } }) })])
    expect(canTake((await all())[0], 'me')).toBe(true)
  })
  it('紅包和轉帳過一天退回，禮物一直等著', async () => {
    await hisSend(ME, { kind: 'red', cents: 520, note: '' })
    await hisSend(ME, { kind: 'gift', cents: 5800, note: '', item: { name: '蛋糕', art: 'cake' } })
    await send(ME, { kind: 'transfer', to: 'c2', cents: 1000, note: '' })
    await check(Date.now() + 25 * HOUR)
    expect(Object.fromEntries((await all()).map((d) => [d.kind, d.state]))).toEqual({ red: 'late', gift: undefined, transfer: 'late' })
    expect(await cents('me')).toBe(100_000)
  })
  it('重新生成換掉的：沒收的當作沒發過，收了的留著', async () => {
    const post = vi.fn()
    await act('pay').run('红包｜5', { ...ME, post })
    await act('pay').run('红包｜6', { ...ME, post })
    const refs = post.mock.calls.map(([x]) => x.share.view)
    await take(refs[0].ref, 'me')
    await onDropped(refs)
    expect((await all()).map((d) => d.id)).toEqual([refs[0].ref])
    // 換掉以後可以再發一樣的。
    await act('pay').run('红包｜6', { ...ME, post })
    expect(await all()).toHaveLength(2)
  })
})

describe('零錢和角色的餘額', () => {
  it('同一件事只算一次，一天有上限', async () => {
    expect(await earn('plan', 'a', 300, '跑步')).toBe(300)
    expect(await earn('plan', 'a', 300, '跑步')).toBe(0)
    let sum = 300
    for (let i = 0; i < 20; i++) sum += await earn('plan', `n${i}`, 300)
    expect(sum).toBe(MOST.plan)
    expect(await cents('me')).toBe(100_000 + MOST.plan)
  })
  it('第一次更新手機記下他有多少錢，之後照開銷和你們之間的帳加減，不會變成負的', async () => {
    const repo = await walletRepo()
    expect(await repo.balance('c2')).toBeUndefined()
    await repo.tally('c2', 30_000, -500)
    expect(await repo.balance('c2')).toBe(30_000)
    await repo.tally('c2', 99_999, -5000)
    expect(await repo.balance('c2')).toBe(25_000)
    await new Promise((ok) => { setTimeout(ok, 3) })
    await hisSend(ME, { kind: 'red', cents: 60_000, note: '' })
    expect(await repo.balance('c2')).toBe(15_000)
    const side = await repo.hisSide('c2')
    expect(side.bills.map((b) => b.amount)).toEqual(expect.arrayContaining([-600, 500]))
  })
  it('他知道你們之間送過什麼', async () => {
    await send(ME, { kind: 'red', to: 'c2', cents: 520, note: '早安' })
    const text = await chat.knows![0].build(ME)
    expect(text).toContain('5.20')
    expect(text).toContain('早安')
  })
})
