// 下棋時角色說的話：開局、關鍵時刻、下完時自己開口，你說話時回你。離開畫面後才回來的也會存起來。
import { ref, type ShallowRef } from 'vue'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { newId } from '@/core/storage'
import { showToast } from '@/ui'
import { lines, userName, worthIt, type Cue } from '../logic/voice'
import type { Match, TalkLine } from '../types'

export type Change = (change: (m: Match) => void) => Promise<void>

export function useTalk(match: ShallowRef<Match | undefined>, change: Change) {
  const { t } = useI18n()
  const waiting = ref(false)
  let turn = 0
  /** 新的一局、又說了一句時，前一句就不等了。 */
  function hush(): void {
    turn += 1
    waiting.value = false
  }
  const add = (from: TalkLine['from'], texts: string[]): Promise<void> => change((m) => { m.talk.push(...texts.map((text) => ({ id: newId(), from, text }))) })

  async function speak(cue: Cue): Promise<void> {
    const m = match.value
    if (!m?.characterId || !aiReady.value) return
    hush()
    const mine = turn
    waiting.value = cue === 'said'
    try {
      const texts = await lines(m, cue)
      if (mine === turn && match.value?.id === m.id) await add('them', texts)
    } catch (err) {
      console.warn('[games] talk failed', err)
      if (cue === 'said' && mine === turn) showToast(t('games.board.noReply'), 'error')
    } finally { if (mine === turn) waiting.value = false }
  }
  /** 自己開口：先記一次，一局才不會說太多。正在回你的話時不插嘴。 */
  async function chime(cue: Exclude<Cue, 'said'>): Promise<void> {
    const m = match.value
    if (!m?.speak || !aiReady.value || (waiting.value && cue === 'moment')) return
    if (cue === 'moment' && !worthIt(m, await userName(m.characterId))) return
    await change((x) => { x.spoke += 1; x.spokeAt = x.moves.length })
    await speak(cue)
  }
  async function say(text: string): Promise<void> {
    await add('me', [text])
    await speak('said')
  }
  return { waiting, chime, say, hush, hear: (texts: string[]) => add('them', texts) }
}
