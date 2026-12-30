// 平常的陪伴：早上、睡前、很久沒聊、紀念日各在什麼時候說，說過就不重複。
import { describe, expect, it, vi } from 'vitest'

vi.mock('../logic/engine', () => ({ live: {}, reply: vi.fn() }))
const { dueGreeting } = await import('../logic/greet')
const { groupDue } = await import('../logic/greetGroup')
const { dayOf } = await import('../logic/days')
const { asked, pending } = await import('../logic/inviteActs')
type Thread = Parameters<typeof dueGreeting>[0]
type Message = Thread['messages'][number]
const HOUR = 3_600_000
const at = (day: number, hour: number): number => new Date(2027, 0, day, Math.floor(hour), Math.round((hour % 1) * 60)).getTime()
let n = 0
const said = (from: 'me' | 'them', time: number, more: Partial<Message> = {}): Message => ({ id: `g${++n}`, from, text: 'x', at: time, ...more })
const thread = (cues: 'off' | 'some' | 'often', messages: Message[], more = {}): Thread => ({ contact: { id: 'a', name: '他', characterId: 'c1', cues, ...more }, messages } as unknown as Thread)
/** 這一天從早到晚每 10 分鐘看一次，說過什麼。 */
function dayOfGreetings(t: Thread, day: number): string[] {
  const done: Record<string, string> = {}
  const found: string[] = []
  for (let m = 0; m < 24 * 6; m++) {
    const now = at(day, m / 6)
    const kind = dueGreeting(t, done, now)
    if (kind) { found.push(kind); done[kind] = kind === 'miss' ? dayOf(t.messages.at(-1)!.at) : dayOf(now) }
  }
  return found
}

describe('什麼時候來說話', () => {
  const yesterday = [said('me', at(4, 20))]
  it('經常：早上和睡前各一次；偶爾：一天只挑一次；關閉：都不說', () => {
    expect(dayOfGreetings(thread('often', yesterday), 5)).toEqual(['morning', 'night'])
    for (const day of [5, 6]) expect(dayOfGreetings(thread('some', [said('me', at(day - 1, 20))]), day)).toHaveLength(1)
    expect(dayOfGreetings(thread('off', yesterday), 5)).toEqual([])
  })
  it('每天、每個人的時間都不一樣', () => {
    const minute = (id: string, day: number): number => Array.from({ length: 24 * 60 }, (_, m) => m).find((m) => dueGreeting(thread('often', [said('me', at(day - 1, 20))], { characterId: id }), {}, at(day, m / 60)))!
    const times = [5, 6, 7, 8, 9, 10].flatMap((day) => ['c1', 'c2'].map((id) => minute(id, day)))
    expect(new Set(times).size).toBeGreaterThan(9)
    expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(60)
  })
  it('半夜和白天不會說早安晚安', () => {
    for (const hour of [0.5, 6.9, 12, 18]) expect(dueGreeting(thread('often', yesterday), {}, at(5, hour))).toBeUndefined()
  })
  it('很久沒聊問一次，同一段空白不再問；一個月沒說話就不再主動', () => {
    const quiet = thread('some', [said('me', at(4, 20))])
    expect(dueGreeting(quiet, {}, at(8, 15))).toBe('miss')
    expect(dueGreeting(quiet, { miss: dayOf(at(4, 20)) }, at(8, 15))).toBeUndefined()
    expect(dueGreeting(quiet, {}, at(4, 20) + 31 * 24 * HOUR)).toBeUndefined()
  })
  it('從沒說過話的角色不會來找你', () => {
    expect(dueGreeting(thread('often', []), {}, at(5, 9.9))).toBeUndefined()
    expect(dueGreeting(thread('often', [said('them', at(4, 20))]), {}, at(5, 9.9))).toBeUndefined()
  })
})
describe('群裡什麼時候自己聊起來', () => {
  const group = (cues: 'off' | 'some' | 'often', messages: Message[], more = {}): Thread => ({ contact: { id: 'g', name: '群', cues, members: [{ id: 'c1', name: '他', seed: 1 }, { id: 'c2', name: '小林', seed: 2 }], since: at(1, 9), ...more }, messages } as unknown as Thread)
  /** 一天每 10 分鐘看一次，聊了幾次、幾點。 */
  function dayInGroup(t: Thread, day: number): { kind: string; hour: number }[] {
    const done: Record<string, string> = {}
    const found: { kind: string; hour: number }[] = []
    for (let m = 0; m < 24 * 6; m++) {
      const kind = groupDue(t, done, at(day, m / 6))
      if (kind) { found.push({ kind, hour: m / 6 }); done[kind === 'mark' ? 'mark' : 'lively'] = dayOf(at(day, 12)) }
    }
    return found
  }
  const recent = [said('me', at(4, 20))]
  it('經常：每天一次，在中午到晚上之間；偶爾：隔一天一次；關閉：不聊', () => {
    const week = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
    const often = week.map((d) => dayInGroup(group('often', [said('me', at(d - 1, 20))]), d))
    expect(often.every((x) => x.length === 1 && x[0].kind === 'lively' && x[0].hour >= 11 && x[0].hour < 19.5)).toBe(true)
    expect(new Set(often.map((x) => x[0].hour)).size).toBeGreaterThan(3)
    const some = week.flatMap((d) => dayInGroup(group('some', [said('me', at(d - 1, 20))]), d)).length
    expect(some).toBe(5)
    expect(dayInGroup(group('off', recent), 5)).toEqual([])
  })
  it('你好幾天沒在群裡說話，有人會提到你；一個月沒說話就不再聊', () => {
    expect(dayInGroup(group('often', recent), 9)[0].kind).toBe('lonely')
    expect(dayInGroup(group('often', [said('me', at(4, 20) - 31 * 24 * HOUR)]), 5)).toEqual([])
  })
  it('設成被 @ 才說、只剩一位能說話，或你還沒在群裡說過話時，不會自己聊', () => {
    expect(dayInGroup(group('often', recent, { talk: 'called' }), 5)).toEqual([])
    expect(dayInGroup(group('often', recent, { members: [{ id: 'c1', name: '他', seed: 1 }, { id: 'c2', name: '小林', seed: 2, muted: true }] }), 5)).toEqual([])
    expect(dayInGroup(group('often', [said('them', at(4, 20))]), 5)).toEqual([])
  })
  it('滿 100 天那天有人提起，提過就不再提', () => {
    expect(dayInGroup(group('some', [said('me', at(99, 20))]), 100).filter((x) => x.kind === 'mark')).toEqual([{ kind: 'mark', hour: 11 }])
  })
})
describe('還沒回應的邀請', () => {
  const card = (title: string, state?: 'yes' | 'no'): Partial<Message> => ({ share: { title, text: title, invite: { key: 'games/xiangqi', ...(state ? { state } : {}) } } })
  const now = at(5, 12)
  it('只算一天內他發的、還沒回應的；同一件事不再發', () => {
    const list = [said('them', now - 30 * HOUR, card('旧的')), said('them', now - HOUR, card('象棋')), said('them', now - HOUR, card('跳棋', 'no')), said('me', now - HOUR, card('我的'))]
    expect(pending(list, now).map((m) => m.share!.title)).toEqual(['象棋'])
    expect(asked(list, { title: '象棋', text: '', invite: { key: 'games/xiangqi' } }, now)).toBe(true)
    expect(asked(list, { title: '跳棋', text: '', invite: { key: 'games/xiangqi' } }, now)).toBe(false)
  })
})
