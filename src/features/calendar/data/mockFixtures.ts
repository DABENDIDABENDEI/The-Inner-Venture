// 假資料內容：照設計稿的 12 月寫的，每個月重複使用同一個節奏。
import type { Mood, Owner, Phase, Task } from '../types'

export const OWNERS: Owner[] = [
  { id: 'me', kind: 'self', name: '我', avatarSeed: 4 },
  { id: 'c_dog', kind: 'char', name: '小狗', avatarSeed: 0 },
]

export const MY_MOODS: Mood[] = ['tired', 'sad', 'calm', 'happy', 'calm', 'happy', 'love', 'excited', 'calm', 'tired', 'happy', 'angry', 'excited']
export const HIS_MOODS: Mood[] = ['calm', 'love', 'happy', 'calm', 'tired', 'love', 'excited', 'happy', 'calm', 'sad', 'love', 'calm', 'happy']

export const MY_NOTES: Record<number, string> = {
  13: '「下午的云很像一条鱼，想拍给他看。」', 12: '「被说了不想听的话，有点气。」', 7: '「他说晚安的时候我笑了好久。」',
}
export const HIS_NOTES: Record<number, string> = {
  13: '「她今天说了三次想我。我也是，只是说得比较少。」', 10: '「她没有回消息，我一直在等。」', 6: '「陪她画了三小时的画，很安静，很好。」',
}

const t = (id: string, name: string, duration: string, done = false, comments = 0): Task => ({ id, name, duration, done, comments })

export const MY_TASKS: Record<number, Task[]> = {
  10: [t('wash', '洗衣服', '30m')],
  13: [t('draw', '画画', '3h', true, 3), t('nail', '美甲', '2h', true, 1), t('read', '读完《梦游》', '1h'), t('walk', '散步', '40m'), t('call', '和他通电话', '30m', false, 2)],
  15: [t('art', '交插画稿', '2h'), t('hair', '剪头发', '1h')],
  18: [t('dentist', '牙医复诊', '1h')],
  20: [t('movie', '和他看电影', '2h')],
  24: [t('gift', '买圣诞礼物', '2h'), t('wrap', '包礼物', '1h'), t('card', '写卡片', '30m')],
  31: [t('fireworks', '跨年看烟火', '晚上')],
}
export const HIS_TASKS: Record<number, Task[]> = {
  13: [t('reply', '回她的消息', '全天', true), t('song', '学一首新歌给她', '1h')],
  20: [t('movie', '陪她看电影', '2h')],
  24: [t('gift', '准备给她的礼物', '—')],
}

export function phaseOf(day: number): Phase {
  if (day <= 5) return 'period'
  if (day >= 29) return 'predict'
  if (day === 15) return 'ovu'
  if (day >= 11 && day <= 16) return 'fertile'
  return day >= 17 ? 'luteal' : 'none'
}
