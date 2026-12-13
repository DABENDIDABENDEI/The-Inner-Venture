// 短信假資料：照設計稿的角色和訊息，時間以「現在」往前推。
import type { SmsRepo } from './repo'
import type { SmsMessage, SmsThread } from '../types'

function ago(days: number, hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

const threads: SmsThread[] = [
  { id: 'dog', name: '小狗', preview: '你怎么不回我消息？', at: ago(0, '23:58'), unread: 3, avatarSeed: 0, blocked: false },
  { id: 'deer', name: '小鹿', preview: '今天的云好像一条鱼', at: ago(0, '19:12'), unread: 1, avatarSeed: 3, blocked: false },
  { id: 'cat', name: '小猫', preview: '晚安，记得把窗户关好', at: ago(0, '07:40'), unread: 0, avatarSeed: 4, blocked: false },
  { id: 'fox', name: '小狐狸', preview: '我在楼下，要下来吗', at: ago(1, '23:30'), unread: 2, avatarSeed: 1, blocked: false },
  { id: 'bunny', name: '小兔', preview: '照片收到了！好可爱', at: ago(1, '18:05'), unread: 0, avatarSeed: 5, blocked: false },
  { id: 'bear', name: '小熊', preview: '早安～今天也要好好吃饭', at: ago(1, '08:20'), unread: 0, avatarSeed: 2, blocked: false },
  { id: 'squirrel', name: '小松鼠', preview: '下次再一起去海边', at: ago(3, '22:47'), unread: 0, avatarSeed: 0, blocked: false },
  { id: 'penguin', name: '小企鹅', preview: '睡了吗', at: ago(3, '00:12'), unread: 0, avatarSeed: 3, blocked: false },
  { id: 'wolf', name: '小狼', preview: '为什么要拉黑我', at: ago(10, '21:16'), unread: 0, avatarSeed: 1, blocked: true, held: 1 },
  { id: 'snake', name: '小蛇', preview: '（3 条消息被拦下）', at: ago(15, '02:40'), unread: 0, avatarSeed: 2, blocked: true, held: 3 },
  { id: 'unknown', name: '陌生号码', preview: '您好，您的包裹……', at: ago(23, '14:03'), unread: 0, avatarSeed: 5, blocked: true, held: 1 },
]

const conversation: Omit<SmsMessage, 'at'>[] = [
  { id: 'm1', from: 'them', text: '在干嘛' },
  { id: 'm2', from: 'me', text: '刚洗完澡，在吹头发' },
  { id: 'm3', from: 'them', text: '今天好冷，你有没有多穿一点' },
  { id: 'm4', from: 'them', text: '你怎么不回我消息？' },
]

const repo: SmsRepo = {
  async getProfile() {
    return { motto: 'someone is thinking of you', avatarSeed: 4 }
  },
  async listThreads() {
    return threads.map((t) => ({ ...t }))
  },
  async getMessages(threadId) {
    const thread = threads.find((t) => t.id === threadId) ?? threads[0]
    const messages = conversation.map((m, i) => ({ ...m, at: ago(0, `23:${50 + i * 2}`) }))
    return { thread: { ...thread }, messages }
  },
  async markRead(threadId) {
    const t = threads.find((x) => x.id === threadId)
    if (t) t.unread = 0
  },
  async markAllRead() {
    threads.forEach((t) => { t.unread = 0 })
  },
  async unblock(threadId) {
    const t = threads.find((x) => x.id === threadId)
    if (t) t.blocked = false
  },
}

export default repo
