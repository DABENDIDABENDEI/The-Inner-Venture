// 聊天室：載入對話、訊息有變動就重讀、送出後請他回覆、捲到最下面。
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { on } from '@/core/events'
import { featureRoute, loadRepo } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { greetingsOf } from '../logic/cards'
import { failures, live, type Live, reply, stop, viewing } from '../logic/engine'
import type { ChatContact, ChatMessage, NewMessage } from '../types'

/** 捲動：原本就在底部附近才跟著往下，正在往上翻時不打擾。鍵盤、表情讓畫面變矮時也一樣。 */
function useStick(scroller: Ref<HTMLElement | null>) {
  const near = (el: HTMLElement): boolean => el.scrollHeight - el.scrollTop - el.clientHeight < 120
  watch(scroller, (el, _, cleanup) => {
    if (!el || typeof ResizeObserver === 'undefined') return
    let stuck = true
    const onScroll = (): void => { stuck = near(el) }
    const sizes = new ResizeObserver(() => { if (stuck) el.scrollTop = el.scrollHeight })
    el.addEventListener('scroll', onScroll, { passive: true })
    sizes.observe(el)
    cleanup(() => { el.removeEventListener('scroll', onScroll); sizes.disconnect() })
  })
  async function toBottom(): Promise<void> {
    await nextTick()
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight })
  }
  async function keep(change: () => Promise<unknown>): Promise<void> {
    const el = scroller.value
    const stick = !el || near(el)
    await change()
    if (stick) await toBottom()
  }
  return { toBottom, keep }
}

const repo = (): Promise<ChatRepo> => loadRepo<ChatRepo>('chat')

/** 從角色卡過來（?with=角色）：接著最近那段聊，沒聊過就開新的。 */
async function openWith(characterId: string): Promise<string> {
  const r = await repo()
  const found = await r.latestWith(characterId)
  return found?.contact.id ?? r.create({ characterId, greeting: (await greetingsOf(characterId))[0] })
}

/** ?ask=1：從別的功能帶東西過來，一進來就請他回。 */
function useRoomId(): () => Promise<string> {
  const { query } = useRoute()
  const router = useRouter()
  return async () => {
    if (query.id && query.ask) {
      await router.replace(featureRoute('chat', 'room', { id: String(query.id) }))
      void reply(String(query.id))
    }
    if (query.id || !query.with) return String(query.id ?? '')
    const id = await openWith(String(query.with))
    await router.replace(featureRoute('chat', 'room', { id }))
    return id
  }
}
/** 改資料；失敗時提示，回傳有沒有成功。 */
function useAct() {
  const { t } = useI18n()
  return async (run: (r: ChatRepo) => Promise<unknown>): Promise<boolean> => {
    try { await run(await repo()); return true } catch { showToast(t('common.error'), 'error'); return false }
  }
}
/** 正在寫的回覆，複製一份，才能比對變化。 */
function liveCopy(id: string): Live | undefined {
  const now = live[id]
  return now && { bubbles: [...now.bubbles], replacing: [...now.replacing], roll: now.roll }
}

export function useChatRoom(scroller: Ref<HTMLElement | null>) {
  const act = useAct()
  const locate = useRoomId()
  const { toBottom, keep } = useStick(scroller)
  const id = ref('')
  const contact = shallowRef<ChatContact>()
  const messages = shallowRef<ChatMessage[]>([])
  const loading = ref(true)
  const error = ref<unknown>(null)
  /** 他正在寫的；undefined＝沒有在回覆。存好重讀完才收掉，畫面不會閃。 */
  const writing = shallowRef<Live>()

  async function refresh(): Promise<void> {
    const data = await (await repo()).getThread(id.value)
    contact.value = data?.contact
    messages.value = data?.messages ?? []
  }
  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      id.value ||= await locate()
      await refresh()
      viewing.value = id.value
      await (await repo()).markRead(id.value)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
      await toBottom()
    }
  }
  async function send(msg: Omit<NewMessage, 'from'>): Promise<boolean> {
    if (!await act((r) => r.add(id.value, [{ from: 'me', state: 'sent', ...msg }]))) return false
    void toBottom()
    void reply(id.value)
    return true
  }
  const quiet = (): Promise<void> => refresh().catch(() => {})
  const off = on('chat:changed', ({ chatId }) => { if (chatId === id.value && !loading.value) void keep(quiet) })
  watch(() => liveCopy(id.value), (now) => keep(async () => {
    if (!now) await quiet()
    writing.value = liveCopy(id.value)
  }), { immediate: true })
  onMounted(load)
  onUnmounted(() => { off(); if (viewing.value === id.value) viewing.value = '' })

  // 重新生成時先藏起舊的那幾句。
  const shown = computed(() => messages.value.filter((m) => !writing.value?.replacing.includes(m.id)))
  const again = (redo = false): Promise<void> => reply(id.value, redo)
  const failure = computed(() => failures[id.value])
  return { id, contact, messages: shown, loading, error, writing, failure, reload: load, act, send, again, stop: () => stop(id.value), toBottom }
}
