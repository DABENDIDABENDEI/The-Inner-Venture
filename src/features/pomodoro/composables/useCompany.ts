// 旁邊陪你的那位：是誰、和他說的話。換人時倒數照走，只換人和對話。
import { computed, ref, shallowRef } from 'vue'
import { aiReady } from '@/core/ai'
import { loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { speakAs } from '@/core/prompt'
import { wording } from '@/core/wording'
import type { PomodoroRepo } from '../data/repo'
import { options } from '../logic/options'
import type { PomoChatLine, PomoSession } from '../types'

const repo = (): Promise<PomodoroRepo> => loadRepo<PomodoroRepo>('pomodoro')

export function useCompany(minutesLeft: () => number) {
  const session = shallowRef<PomoSession>()
  const chat = ref<PomoChatLine[]>([])
  const seen = ref(false)

  async function meet(): Promise<PomoSession> {
    const r = await repo()
    const s = await r.getSession()
    chat.value = await r.listChat(s.companion.id)
    session.value = s
    seen.value = false
    return s
  }
  /** 記了一段專注：只更新輪數和累計時間。 */
  async function recount(): Promise<void> {
    const next = await (await repo()).getSession()
    if (next.companion.id === session.value?.companion.id) session.value = next
  }
  /** 等他回的時候可能換了人，只有還是同一位才放進畫面。 */
  async function say(id: string, line: string, from?: PomoChatLine['from']): Promise<void> {
    const saved = await (await repo()).sendChat(id, line, from)
    if (session.value?.companion.id === id) chat.value.push(saved)
  }
  async function send(text: string): Promise<void> {
    const s = session.value
    if (!text.trim() || !s) return
    const { id } = s.companion
    await say(id, text.trim())
    if (!aiReady.value || !id) return
    try {
      const task = wording('pomodoro.ask', { user: callMe(await meFor({ characterId: id })), task: options.value.task || i18n.global.t('pomodoro.anyTask'), minutes: minutesLeft(), text: text.trim() })
      await say(id, await speakAs(id, task), 'them')
    } catch (err) { console.warn('[pomodoro] reply failed', err) }
  }

  const theirLines = computed(() => chat.value.filter((c) => c.from === 'them').slice(-3))
  const unread = computed(() => (seen.value ? 0 : theirLines.value.length))
  return { session, chat, seen, meet, recount, send, theirLines, unread }
}
