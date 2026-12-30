// 找到藏起來的東西時，在他的手機畫面上方顯示一下。
import { ref } from 'vue'

export const note = ref<{ title: string; text: string }>()
let timer: ReturnType<typeof setTimeout> | undefined
export function showNote(title: string, text: string): void {
  clearTimeout(timer)
  note.value = { title, text }
  timer = setTimeout(() => { note.value = undefined }, 4500)
}
