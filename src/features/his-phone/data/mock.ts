import { formatMonthDayWeekday, formatTime } from '@/core/i18n'
import { callMe, getMainCharacter, getMe, SAMPLE_CHARACTER } from '@/core/identity'
import { isUsable, loadRepo } from '@/core/feature'
import { collection, newId } from '@/core/storage'
import type { HisPhoneRepo } from './repo'
import type { ChatLog, HisAppData, HisAppId, LockInfo, Memo } from '../types'

const lock: LockInfo = { hint: '提示：你们第一次见面的日子', notice: { from: '波斯小猫猫', text: '今天也要早点回家哦', time: '现在' } }
const CODE = '0520'

const data: HisAppData = {
  memo: [
    { id: 'm1', title: '她喜欢的', body: '布丁要焦糖的，不要芒果。\n下雨天会想听慢歌。\n怕黑，但不承认。', date: '置顶', pinned: true },
    { id: 'm2', title: '周年纪念', body: '订花（白色桔梗）\n写一张卡片，不要太肉麻\n她说想去海边', date: '5月12日' },
    { id: 'm3', title: '下班买', body: '猫粮、牛奶、她说的那款护手霜', date: '昨天' },
  ],
  album: [
    { id: 'a1', tone: 0, caption: '她睡着的时候', date: '昨天' },
    { id: 'a2', tone: 2, caption: '一起看的晚霞', date: '周六' },
    { id: 'a3', tone: 5, caption: '暹罗偷吃布丁', date: '周三' },
    { id: 'a4', tone: 1, caption: '她画的我', date: '上周' },
    { id: 'a5', tone: 3, caption: '第一次约会的车票', date: '去年' },
    { id: 'a6', tone: 4, caption: '雨夜', date: '去年' },
  ],
  chats: [
    { id: 'c1', name: '小林', seed: 3, time: '21:30', lines: [{ from: 'them', text: '周末打球吗' }, { from: 'him', text: '不了，要陪她' }, { from: 'them', text: '……又是她' }, { from: 'him', text: '嗯，一直都是她' }] },
    { id: 'c2', name: '妈妈', seed: 5, time: '昨天', lines: [{ from: 'them', text: '什么时候带她回来吃饭' }, { from: 'him', text: '等她准备好' }] },
    { id: 'c3', name: '花店', seed: 2, time: '5月10日', lines: [{ from: 'him', text: '白色桔梗，十二号下午送到' }, { from: 'them', text: '好的，卡片写什么呢？' }, { from: 'him', text: '我自己写' }] },
  ],
  browser: [
    { id: 'b1', kind: 'search', text: '女朋友失眠怎么办', time: '02:13' },
    { id: 'b2', kind: 'search', text: '热可可怎么煮才好喝', time: '昨天' },
    { id: 'b3', kind: 'page', text: '海边民宿推荐 | 适合两个人的小镇', time: '昨天' },
    { id: 'b4', kind: 'search', text: '暹罗猫可以吃布丁吗', time: '周三' },
    { id: 'b5', kind: 'search', text: '怎么写不肉麻的情书', time: '5月11日' },
  ],
}

type Stored = Memo & { characterId: string }
const memos = collection<Stored>('his_phone_memos', data.memo.map((m) => ({ ...m, characterId: SAMPLE_CHARACTER })), () => undefined)

interface Talk { messages: { from: 'me' | 'them'; text: string; at: number }[] }
/** 他手機裡和你的對話，就是你們真的聊天記錄。 */
async function ours(characterId: string): Promise<ChatLog[]> {
  if (!isUsable('chat')) return []
  const [found, me] = await Promise.all([(await loadRepo<{ latestWith(id: string): Promise<Talk | undefined> }>('chat')).latestWith(characterId), getMe()])
  const lines = (found?.messages ?? []).filter((m) => m.text).slice(-12)
  if (!lines.length) return []
  return [{ id: 'us', name: callMe(me), seed: me?.seed ?? 4, time: formatTime(new Date(lines.at(-1)!.at)), lines: lines.map((m) => ({ from: m.from === 'them' ? 'him' as const : 'them' as const, text: m.text })) }]
}

/** 範例內容只屬於範例裡的那張角色卡，別的角色從空的開始。 */
const LOADERS: { [K in HisAppId]: (id: string) => Promise<HisAppData[K]> } = {
  memo: async (id) => (await memos.list()).filter((m) => m.characterId === id),
  album: async (id) => (id === SAMPLE_CHARACTER ? structuredClone(data.album) : []),
  chats: async (id) => [...await ours(id), ...(id === SAMPLE_CHARACTER ? structuredClone(data.chats) : [])],
  browser: async (id) => (id === SAMPLE_CHARACTER ? structuredClone(data.browser) : []),
}

const repo: HisPhoneRepo = {
  async lock() { return { ...lock, notice: { ...lock.notice, from: callMe(await getMe()) } } },
  async unlock(code) { return code === CODE },
  addMemo: (characterId, title, body) => memos.update((rows) => {
    const at = rows.findIndex((m) => !m.pinned)
    rows.splice(at < 0 ? rows.length : at, 0, { id: newId(), title, body, date: formatMonthDayWeekday(new Date()), characterId })
  }),
  async app(id) {
    const him = await getMainCharacter()
    return him ? LOADERS[id](him.id) : []
  },
}

export default repo
