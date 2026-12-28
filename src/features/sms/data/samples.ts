// 範例短信，讓第一次打開時有東西看。只屬於範例裡的那三張角色卡，卡片刪掉就跟著不見。
import type { SmsMessage } from '../types'

/** 幾天前的幾點。都在昨天以前，不會出現未來的短信。 */
function at(daysAgo: number, time: string): number {
  const [h, m] = time.split(':').map(Number)
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, h, m).getTime()
}
const s = (id: string, from: 'me' | 'them', text: string, daysAgo: number, time: string): SmsMessage =>
  ({ id, from, text, at: at(daysAgo, time), sample: true, ...(from === 'me' ? { state: 'read' as const } : {}) })

export const LOGS: Record<string, SmsMessage[]> = {
  c1: [
    s('s1', 'them', '在干嘛', 1, '23:02'),
    s('s2', 'me', '刚洗完澡，在吹头发', 1, '23:05'),
    s('s3', 'them', '今天好冷，你有没有多穿一点', 1, '23:06'),
    s('s4', 'them', '你怎么不回我消息？', 1, '23:41'),
  ],
  c2: [s('s5', 'them', '今天的云好像一条鱼', 1, '19:12')],
  c3: [s('s6', 'me', '我出门了', 2, '08:20'), s('s7', 'them', '喵。窗户没关。', 2, '08:31')],
}
export const UNREAD: Record<string, number> = { c1: 2, c2: 1 }
/** 角色卡刪掉以後，或角色卡 App 關著時用的名字。 */
export const PEOPLE = [{ id: 'c1', name: '他', seed: 1 }, { id: 'c2', name: '小林', seed: 3 }, { id: 'c3', name: '暹罗', seed: 4 }]

/** 還沒設定 API 時的示範回覆，和在對話裡拉黑以後發來的那一則。 */
const REPLIES = ['刚看到。', '嗯，知道了。', '在路上，等下打给你。', '好，早点休息。', '今天风很大，出门多穿点。']
export const SAMPLE_SHUT = '你把我拉黑了？'
export const sampleReply = (n: number): string => REPLIES[n % REPLIES.length]
