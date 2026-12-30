// 打開 App 後在背後跑的：發生了什麼事時，讓角色主動來說；約好的電話到時間就響；早上、睡前、很久沒聊時來說說話；聊滿幾則就整理一次記憶。
import { on } from '@/core/events'
import { autoTidy } from './autoMemory'
import { watchCalls } from './call/incoming'
import { watchGreetings } from './greet'
import { onCue } from './initiative'
import { onEvent, onTell } from './tell'

export default function start(): void {
  on('companion:cue', (cue) => { void onCue(cue) })
  on('companion:tell', (it) => { onTell(it).catch((err) => { console.warn('[chat] tell failed', err) }) })
  on('chat:event', (it) => { onEvent(it).catch((err) => { console.warn('[chat] event failed', err) }) })
  on('chat:reply-finished', ({ chatId, messageId }) => { autoTidy(chatId, messageId).catch((err) => { console.warn('[chat] tidy failed', err) }) })
  watchCalls()
  watchGreetings()
}
