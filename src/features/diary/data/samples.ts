// 範例：和示例角色的一本日記。不會拿去問 AI。
import { SAMPLE_CHARACTER } from '@/core/identity'
import type { DiaryBook, DiaryPage } from '../types'

const HOUR = 3_600_000
const ago = (days: number, hour: number, minute: number): number => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.setHours(hour, minute, 0, 0)
}
const base = { characterId: SAMPLE_CHARACTER, given: true, read: true, sample: true, notes: [], stickers: [] }

export const sampleBooks = (): DiaryBook[] => [{
  id: SAMPLE_CHARACTER, title: '别给别人看', cover: 'navy', sticker: 'moon', sheet: { paper: 'lined', tape: 'yellow' }, holder: 'me', since: Date.now() - 20 * HOUR, pace: 'soon', adorned: true, sample: true,
}]
export const samplePages = (): DiaryPage[] => [
  { ...base, id: 'd1', by: 'him', at: ago(3, 23, 12), weather: '小雨', mood: '说不上来', stickers: ['rain'], text: '你说要写交换日记，我答应得很快，结果坐在桌前半小时，只写了日期。\n今天下班路过那家花店，桔梗卖完了。老板说明天会到。\n~~其实我是绕路过去的。~~ 顺路。' },
  { ...base, id: 'd2', by: 'me', at: ago(2, 22, 40), weather: '阴', mood: '有点累', text: '今天开了四个会，回家路上一直在发呆。\n公车上有人在听歌，漏音，刚好是你上次放的那首。\n突然就没那么累了。', notes: [{ id: 's1', quote: '刚好是你上次放的那首', text: '下次一人一只耳机。', by: SAMPLE_CHARACTER }, { id: 's2', quote: '四个会', text: '辛苦了。', by: SAMPLE_CHARACTER }] },
  { ...base, id: 'd3', by: 'him', at: ago(1, 23, 48), weather: '放晴了', mood: '==很好==', stickers: ['flower', 'coffee'], tucked: '明天早上看一下门口。', found: false, text: '桔梗买到了，白色的。没有写卡片，因为想说的都写在这里了。\n你说累的时候会想到那首歌，我今天循环了一整天。同事问我是不是只有一首歌。\n是。目前只需要这一首。' },
]
