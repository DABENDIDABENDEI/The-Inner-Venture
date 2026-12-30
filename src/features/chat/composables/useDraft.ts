// 寫到一半的字：離開聊天室再回來還在。其他畫面也能先放一句進去（Agent 模式的例子）。只留到關掉 App。
import { ref, watch, type Ref } from 'vue'

const drafts = new Map<string, string>()
export const putDraft = (chatId: string, text: string): void => { drafts.set(chatId, text) }

export function useDraft(id: Ref<string>): Ref<string> {
  const draft = ref('')
  watch(id, (now) => { if (now) draft.value ||= drafts.get(now) ?? '' }, { immediate: true })
  watch(draft, (text) => {
    if (text) drafts.set(id.value, text)
    else drafts.delete(id.value)
  })
  return draft
}
