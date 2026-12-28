// 一段短信：打開時標為已讀，有變動就重讀，送出後等角色回。
import { computed, onMounted, onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { aiReady } from '@/core/ai'
import { on } from '@/core/events'
import { i18n, useI18n } from '@/core/i18n'
import { withStamps } from '@/core/talk'
import { showToast, useStick } from '@/ui'
import type { SmsRepo } from '../data/repo'
import { chatSides, freeInChat, type ChatSide } from '../logic/chatSide'
import { ask, cancel, failures, latest, live, smsRepo, viewing } from '../logic/engine'
import { everyOf } from '../logic/nudge'
import type { SmsDetail } from '../types'

async function act(run: (r: SmsRepo) => Promise<unknown>): Promise<boolean> {
  try { await run(await smsRepo()); return true } catch { showToast(i18n.global.t('common.error'), 'error'); return false }
}
/** 拉黑、解除、刪除、對話那邊解除。都先停掉正在等的回覆。 */
function useActions(id: string) {
  function stop(): void {
    cancel(id)
    delete failures[id]
  }
  /** 拉黑號碼以後，角色會再試著發一次，看得到但不會通知。 */
  async function block(on: boolean): Promise<void> {
    stop()
    if (await act((r) => r.setBlocked(id, on)) && on && aiReady.value) void ask(id, 'blocked')
  }
  function clear(): Promise<boolean> {
    stop()
    return act((r) => r.clear(id))
  }
  async function openChat(): Promise<void> {
    stop()
    await act(() => freeInChat(id))
  }
  return { block, clear, openChat }
}

export function useThread(scroller: Ref<HTMLElement | null>) {
  const { t } = useI18n()
  const id = String(useRoute().query.id ?? '')
  const detail = shallowRef<SmsDetail>()
  const loading = ref(true)
  const error = ref<unknown>(null)
  const side = shallowRef<ChatSide>()
  const thread = computed(() => detail.value?.thread)
  const every = computed(() => (thread.value ? everyOf(thread.value, side.value) : 0))
  // 重新回覆時先藏起舊的那幾則。
  const messages = computed(() => (detail.value?.messages ?? []).filter((m) => !live[id]?.replacing.includes(m.id)))
  const { start, toBottom, settle, keep } = useStick(scroller, () => messages.value.length)
  const rows = computed(() => withStamps(messages.value, { today: t('sms.day.today'), yesterday: t('sms.day.yesterday') }, start.value))
  /** 你在等的短信。角色自己要發的不先說。 */
  const waiting = computed(() => !!live[id]?.asked)
  const failure = computed(() => failures[id])

  async function refresh(): Promise<void> {
    const [found, sides] = await Promise.all([(await smsRepo()).getThread(id), chatSides()])
    side.value = sides.get(id)
    detail.value = found
  }
  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      await refresh()
      viewing.value = id
      await (await smsRepo()).markRead(id)
    } catch (err) { error.value = err } finally {
      loading.value = false
      await settle()
    }
  }
  async function send(text: string): Promise<boolean> {
    if (!await act((r) => r.add(id, [{ from: 'me', text }]))) return false
    void toBottom()
    void ask(id)
    return true
  }
  const newest = computed(() => latest(messages.value))
  /** 請角色回；redo 是換掉最後一次發來的，原本是主動發的就還是主動發。 */
  function again(redo = false): void {
    const before = messages.value.filter((m) => m.from !== 'event' && !newest.value.includes(m.id)).at(-1)
    void ask(id, !redo || before?.from === 'me' ? 'reply' : side.value?.shutAt ? 'shut' : 'first', redo)
  }
  const off = on('sms:changed', ({ id: changed }) => { if (!loading.value && (!changed || changed === id)) void keep(() => refresh().catch(() => {})) })
  watch([waiting, failure], settle, { flush: 'post' })
  onMounted(load)
  onUnmounted(() => { off(); if (viewing.value === id) viewing.value = '' })
  return { id, thread, every, side, again, messages, rows, newest, waiting, failure, loading, error, reload: load, act, send, ...useActions(id) }
}
