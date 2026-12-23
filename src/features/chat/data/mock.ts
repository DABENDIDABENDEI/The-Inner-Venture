import { listCharacters, resolveIdentity } from '@/core/identity'
import type { ChatRepo } from './repo'
import type { ChatContact, ChatMessage } from '../types'

// 綁定角色卡用 characterId 明確指定，不靠名字猜；讀書會是群組，不綁。
const CONTACTS: ChatContact[] = [
  { id: 'him', name: '他', seed: 1, status: '在线', pinned: true, characterId: 'c1' },
  { id: 'lin', name: '小林', seed: 3, status: '2 小时前在线', characterId: 'c2' },
  { id: 'club', name: '读书会', seed: 2, status: '5 位成员' },
  { id: 'cat', name: '暹罗', seed: 4, status: '昨天在线', characterId: 'c3' },
]
const m = (id: string, from: 'me' | 'them', text: string, time: string, day: string): ChatMessage => ({ id, from, text, time, day, state: from === 'me' ? 'read' : undefined })
const LOGS: Record<string, ChatMessage[]> = {
  him: [
    m('h1', 'them', '今天下雨了，记得带伞。', '08:12', '昨天'),
    m('h2', 'me', '带了！你送的那把蓝色的。', '08:20', '昨天'),
    m('h3', 'them', '到家了吗？记得吃饭。', '21:40', '今天'),
    m('h4', 'me', '到啦，刚吃完面', '21:42', '今天'),
    m('h5', 'them', '那就好。今晚要不要一起听歌？', '21:43', '今天'),
  ],
  lin: [m('l1', 'them', '周末的剧本我写好了，传给你看', '20:15', '今天')],
  club: [m('c1', 'them', '明晚八点线上见', '18:02', '今天')],
  cat: [m('k1', 'them', '喵。', '23:10', '昨天')],
}
const unread: Record<string, number> = { him: 1, lin: 1, club: 3, cat: 0 }
const REPLIES = ['嗯嗯，我在听。', '好呀，那我们一起。', '你今天辛苦了。', '哈哈，你真可爱。', '等我一下，马上回来。', '想你了。']
const now = (): string => {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

const repo: ChatRepo = {
  // 名字、顏色、頭像只在讀出時照角色卡換上，不寫回 CONTACTS。
  async listThreads() {
    const chars = await listCharacters()
    return CONTACTS.map((c) => {
      const last = LOGS[c.id].at(-1)
      return { contact: resolveIdentity({ ...c }, chars), last: last?.text ?? '', time: last?.time ?? '', unread: unread[c.id] ?? 0 }
    })
  },
  async getThread(id) {
    const contact = CONTACTS.find((c) => c.id === id)
    if (!contact) return undefined
    const chars = await listCharacters()
    return { contact: resolveIdentity({ ...contact }, chars), messages: LOGS[id].map((x) => ({ ...x })) }
  },
  async send(id, text) {
    const msg = m(`s${Date.now()}`, 'me', text, now(), '今天')
    msg.state = 'sent'
    LOGS[id].push(msg)
    return { ...msg }
  },
  async awaitReply(id) {
    await wait(1200)
    const msg = m(`r${Date.now()}`, 'them', REPLIES[LOGS[id].length % REPLIES.length], now(), '今天')
    LOGS[id].push(msg)
    return { ...msg }
  },
  async markRead(id) { unread[id] = 0 },
}

export default repo
