// 打開 App 後在背後跑的：發生了什麼事時，讓角色主動來說。
import { on } from '@/core/events'
import { onCue } from './initiative'

export default function start(): void {
  on('companion:cue', (cue) => { void onCue(cue) })
}
