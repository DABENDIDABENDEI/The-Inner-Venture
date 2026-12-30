// 聊天室裡傳表情包：從面板選，或打的字剛好是某一張的名稱時從輸入框上面選。
import { computed, onMounted, type Ref } from 'vue'
import { loadPacks, markUsed, type Sticker } from '../data/stickers'
import { sentSticker, stickersFor } from '../logic/sticker'
import type { NewMessage } from '../types'

export function useStickers(draft: Ref<string>, send: (msg: Omit<NewMessage, 'from'>) => Promise<boolean>) {
  onMounted(() => { void loadPacks().catch(() => {}) })
  const hinted = computed(() => stickersFor(draft.value))
  /** instead：代替正在打的字。 */
  async function sticker(picked: Sticker, instead = false): Promise<void> {
    if (!await send(sentSticker(picked))) return
    markUsed(picked)
    if (instead) draft.value = ''
  }
  return { hinted, sticker }
}
