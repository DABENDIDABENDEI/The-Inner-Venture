// App 內的輕提示。core/notify 之後會用它顯示 App 內通知。
import { reactive } from 'vue'

export interface ToastItem { id: number; text: string; tone: 'info' | 'error' }

export const toasts = reactive<ToastItem[]>([])
let seq = 0

export function showToast(text: string, tone: ToastItem['tone'] = 'info', ms = 2400): void {
  const id = ++seq
  toasts.push({ id, text, tone })
  setTimeout(() => {
    const i = toasts.findIndex((t) => t.id === id)
    if (i >= 0) toasts.splice(i, 1)
  }, ms)
}
