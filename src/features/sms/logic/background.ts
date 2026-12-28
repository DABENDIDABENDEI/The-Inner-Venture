// 打開 App 後在背後跑的：在對話裡被拉黑的角色改發短信、角色主動發短信、更新和其他功能的通知。
import { on } from '@/core/events'
import { isUsable } from '@/core/feature'
import { ask, cancel, smsRepo } from './engine'
import { deliverNews, notify } from './notices'
import { watchNudges } from './nudge'

const quietly = (work: Promise<unknown>): void => { work.catch((err) => console.warn('[sms] background failed', err)) }

/** 在對話裡拉黑或解除：短信裡留一行記錄；被拉黑的角色馬上發短信來。 */
export async function onChatBlocked(id: string, blocked: boolean): Promise<void> {
  if (!isUsable('sms')) return
  cancel(id)
  const thread = await (await smsRepo()).add(id, [{ from: 'event', text: blocked ? 'shut' : 'opened' }])
  if (blocked && !thread.blockedAt) await ask(id, 'shut')
}

export default function start(): void {
  on('chat:blocked', ({ characterId, on: blocked }) => quietly(onChatBlocked(characterId, blocked)))
  on('notice:new', ({ from, text }) => quietly(notify(from, text)))
  setTimeout(() => quietly(deliverNews()), 2500)
  watchNudges()
}
