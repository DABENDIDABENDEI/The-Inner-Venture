// 這段對話的裝扮。讀不到時用預設的樣子，不擋住聊天。
import { shallowRef, watch, type Ref } from 'vue'
import { getLook } from '../data/looks'
import { tidyLook, type ChatLook } from '../looks'

export function useChatLook(id: Ref<string>) {
  const look = shallowRef<ChatLook>()
  watch(id, async (chatId) => {
    if (chatId) look.value = await getLook(chatId).then((x) => x.look, () => tidyLook())
  }, { immediate: true })
  return look
}
