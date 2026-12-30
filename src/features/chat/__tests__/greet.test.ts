// 平常的陪伴：早上、睡前、很久沒聊、紀念日各在什麼時候說，說過就不重複。
import { describe, expect, it, vi } from 'vitest'

vi.mock('../logic/engine', () => ({ live: {}, reply: vi.fn() }))
const { dayOf, dueGreeting } = await import('../logic/greet')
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
