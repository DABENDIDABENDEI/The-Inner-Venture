import { watch, onBeforeUnmount, type Ref } from 'vue'

/** open 為 true 時，按 Esc 就把它設成 false（電腦版關閉彈窗）。 */
export function useEscape(open: Ref<boolean>): void {
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') open.value = false
  }
  watch(open, (v) => {
    if (v) document.addEventListener('keydown', onKey)
    else document.removeEventListener('keydown', onKey)
  }, { immediate: true })
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
}
