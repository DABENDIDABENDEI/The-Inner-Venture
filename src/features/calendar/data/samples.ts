// 範例角色的日曆內容：照設計稿的 12 月寫的。心情和日記每個月重複同一個節奏，待辦放在這個月。自己的日曆從空的開始。
import { SAMPLE_CHARACTER } from '@/core/identity'
import { dateKey } from '../logic/dates'
import type { Mood, Task } from '../types'

export const HIS_MOODS: Mood[] = ['calm', 'love', 'happy', 'calm', 'tired', 'love', 'excited', 'happy', 'calm', 'sad', 'love', 'calm', 'happy']
export const HIS_NOTES: Record<number, string> = {
  13: '「她今天说了三次想我。我也是，只是说得比较少。」', 10: '「她没有回消息，我一直在等。」', 6: '「陪她画了三小时的画，很安静，很好。」',
}

/** 沒有設定 API 時，完成計劃後的示範留言。 */
export const CHEERS = ['做完了？我就知道你可以。', '辛苦了，去喝口水再继续。', '今天也很厉害，晚点跟我说说。', '记下来了，这一件算你赢。', '好，那剩下的时间归我。']

const now = new Date()
const task = (id: string, day: number, name: string, time?: string, done = false): Task => ({
  id: `sample-${id}`, ownerId: SAMPLE_CHARACTER, date: dateKey(now.getFullYear(), now.getMonth() + 1, day), name, time, done, createdAt: 0,
})
export const HIS_TASKS: Task[] = [
  task('reply', 13, '回她的消息', undefined, true),
  task('song', 13, '学一首新歌给她', '21:00'),
  task('movie', 20, '陪她看电影', '19:30'),
  task('gift', 24, '准备给她的礼物'),
]
