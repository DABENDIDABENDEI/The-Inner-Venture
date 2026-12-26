// 點變數時插到游標的位置，插完游標停在後面。body 放在包著輸入框的那一層。
import { nextTick, type Ref } from 'vue'

export function useInsert(body: Ref<HTMLElement | undefined>, read: () => string, write: (text: string) => void) {
  return async function insert(token: string): Promise<void> {
    const area = body.value?.querySelector('textarea')
    const text = read()
    const at = area?.selectionStart ?? text.length
    const end = area?.selectionEnd ?? at
    write(text.slice(0, at) + token + text.slice(end))
    await nextTick()
    area?.focus()
    area?.setSelectionRange(at + token.length, at + token.length)
  }
}
