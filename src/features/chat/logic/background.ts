// 打開 App 後在背後跑的：發生了什麼事時，讓角色主動來說；約好的電話到時間就響。
import { on } from '@/core/events'
import { watchCalls } from './call/incoming'
import { onCue } from './initiative'
import { onTell } from './tell'

export default function start(): void {
  on('companion:cue', (cue) => { void onCue(cue) })
  on('companion:tell', (it) => { onTell(it).catch((err) => { console.warn('[chat] tell failed', err) }) })
  watchCalls()
}
