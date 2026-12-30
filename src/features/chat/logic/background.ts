// 打開 App 後在背後跑的：發生了什麼事時，讓角色主動來說；約好的電話到時間就響；早上、睡前、很久沒聊時來說說話。
import { on } from '@/core/events'
import { watchCalls } from './call/incoming'
import { watchGreetings } from './greet'
import { onCue } from './initiative'
import { onTell } from './tell'

export default function start(): void {
  on('companion:cue', (cue) => { void onCue(cue) })
  on('companion:tell', (it) => { onTell(it).catch((err) => { console.warn('[chat] tell failed', err) }) })
  watchCalls()
  watchGreetings()
}
