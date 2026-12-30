// 範例對話，讓第一次打開時有東西看。綁定角色卡用 characterId 明確指定，不靠名字猜；讀書會是群聊，成員是三位範例角色。
import type { ChatContact, ChatMessage, Member } from '../types'

const CLUB: Member[] = [{ id: 'c1', name: '他', seed: 1 }, { id: 'c2', name: '小林', seed: 3 }, { id: 'c3', name: '暹罗', seed: 4 }]
export function joinClub(contact: ChatContact): void {
  if (contact.id !== 'club' || contact.members) return
  Object.assign(contact, { members: CLUB.map((m) => ({ ...m })), nickname: contact.nickname || contact.name, status: '' })
}

export const CONTACTS: ChatContact[] = [
  {
    id: 'him', name: '他', seed: 1, status: '在线', pinned: true, characterId: 'c1', since: Date.now() - 45 * 86_400_000,
    mood: { name: '🌧️ 想你', line: '下雨天适合听旧唱片', at: Date.now() - 86_400_000 },
    bond: { name: '会留一盏灯给你的人', feeling: '还没说破。但听到你说到家了，我才会真的去睡。', at: Date.now() - 86_400_000, past: [{ name: '常一起回家的人', at: Date.now() - 20 * 86_400_000 }] },
    notes: [
      { id: 'n1', text: '下雨天一起听那张旧唱片', by: 'him', at: Date.now() - 2 * 86_400_000 },
      { id: 'n2', text: '把蓝色的伞还给他', by: 'me', at: Date.now() - 3 * 86_400_000, done: true },
    ],
  },
  { id: 'lin', name: '小林', seed: 3, status: '2 小时前在线', characterId: 'c2' },
  { id: 'club', name: '读书会', nickname: '读书会', seed: 2, status: '', members: CLUB },
  { id: 'cat', name: '暹罗', seed: 4, status: '昨天在线', characterId: 'c3' },
]

/** 最後一則是 21:43，還沒到這個時間就整批往前移一天，才不會出現未來的訊息。 */
function clock(now = new Date()) {
  const late = now.getHours() * 60 + now.getMinutes() >= 21 * 60 + 43
  return (daysAgo: number, time: string): number => {
    const [h, min] = time.split(':').map(Number)
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo - (late ? 0 : 1), h, min).getTime()
  }
}
const at = clock()
const m = (id: string, from: 'me' | 'them', text: string, daysAgo: number, time: string): ChatMessage =>
  ({ id, from, text, at: at(daysAgo, time), ...(from === 'me' ? { state: 'read' as const } : {}) })

export const LOGS: Record<string, ChatMessage[]> = {
  him: [
    m('h1', 'them', '今天下雨了，记得带伞。', 1, '08:12'),
    m('h2', 'me', '带了！你送的那把蓝色的。', 1, '08:20'),
    m('h3', 'them', '到家了吗？记得吃饭。', 0, '21:40'),
    m('h4', 'me', '到啦，刚吃完面', 0, '21:42'),
    m('h5', 'them', '那就好。今晚要不要一起听歌？', 0, '21:43'),
  ],
  lin: [m('l1', 'them', '周末的剧本我写好了，传给你看', 0, '20:15')],
  club: [
    { ...m('c0', 'them', '这周那本我一个晚上就看完了', 0, '17:58'), who: 'c2' },
    { ...m('c2', 'them', '我还停在第三章。', 0, '18:00'), who: 'c1' },
    { ...m('c1', 'them', '明晚八点线上见，谁都不准剧透', 0, '18:02'), who: 'c2' },
  ],
  cat: [m('k1', 'them', '喵。', 1, '23:10')],
}
export const UNREAD: Record<string, number> = { him: 1, lin: 1, club: 3, cat: 0 }

/** 還沒設定 API 時的示範回覆。 */
const REPLIES = ['嗯嗯，我在听。', '好呀，那我们一起。', '你今天辛苦了。', '哈哈，你真可爱。', '等我一下，马上回来。', '想你了。']
export const sampleReply = (n: number): string => REPLIES[n % REPLIES.length]
