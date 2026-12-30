// 引用：正在引用哪一句、下一則訊息帶上它、點引用跳回原本那句。
import { computed, onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import type { TalkQuote } from '@/core/feature'
import { showToast, useKept } from '@/ui'
import { placeOf, quoteOf } from '../logic/quote'
import type { ChatMessage, NewMessage } from '../types'

interface Room {
  scroller: Ref<HTMLElement | null>
  messages: Ref<ChatMessage[]>
  reveal: (index: number, id: string) => Promise<void>
  send: (msg: Omit<NewMessage, 'from'>) => Promise<boolean>
}
const FLASH = 1600

/** ?at=：從聊天記錄點過來的，畫好以後跳到那一則。從下一頁返回時不再跳一次。 */
function useArrive(scroller: Ref<HTMLElement | null>, jump: (to: TalkQuote) => Promise<void>): void {
  const at = String(useRoute().query.at ?? '')
  const arrived = useKept('arrived', !at)
  watch(scroller, (el) => {
    if (!el || arrived.value) return
    arrived.value = true
    void jump({ id: at, text: '' })
  }, { flush: 'post' })
}

export function useQuote({ scroller, messages, reveal, send }: Room, nameOf: (who?: string) => string) {
  const { t } = useI18n()
  const picked = shallowRef<TalkQuote>()
  /** 剛跳過去的那一則，亮一下。 */
  const marked = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  onUnmounted(() => clearTimeout(timer))

  async function jump(to: TalkQuote): Promise<void> {
    const index = placeOf(messages.value, to)
    if (index < 0) return showToast(t('chat.quote.gone'))
    const { id } = messages.value[index]
    await reveal(index, id)
    marked.value = id
    clearTimeout(timer)
    timer = setTimeout(() => { marked.value = '' }, FLASH)
  }
  useArrive(scroller, jump)
  /** 傳出去的下一則帶上引用；沒傳成功就留著。 */
  async function say(msg: Omit<NewMessage, 'from'>): Promise<boolean> {
    const quote = picked.value
    picked.value = undefined
    const sent = await send(quote ? { ...msg, quote } : msg)
    if (!sent) picked.value = quote
    return sent
  }
  /** 顯示用：誰說的、說了什麼、是圖片或表情包的話是哪一張。 */
  const shown = (quote?: TalkQuote) => {
    const from = quote && messages.value.find((m) => m.id === quote.id)
    return quote && { ...quote, name: nameOf(quote.who), imageId: from?.imageId, sticker: from?.sticker }
  }
  return { quoting: computed(() => shown(picked.value)), shown, marked, jump, say, quote: (m: ChatMessage) => { picked.value = quoteOf(m) }, drop: () => { picked.value = undefined } }
}
/** 一則引用要顯示的內容。 */
export type ShownQuote = NonNullable<ReturnType<ReturnType<typeof useQuote>['shown']>>
