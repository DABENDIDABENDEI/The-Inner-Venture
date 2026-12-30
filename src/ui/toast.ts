// App 內的輕提示，和收到訊息時從上面滑下來的橫幅（點一下去看）。
import { reactive } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

/** 誰傳來的、點了去哪裡。 */
export interface ToastFrom { name: string; seed?: number; avatarId?: string; to?: RouteLocationRaw }
export interface ToastItem { id: number; text: string; tone: 'info' | 'error'; from?: ToastFrom }

export const toasts = reactive<ToastItem[]>([])
let seq = 0
/** 橫幅要看清楚是誰、說什麼，留久一點。 */
const LONGER = 5000

export function dropToast(id: number): void {
  const i = toasts.findIndex((t) => t.id === id)
  if (i >= 0) toasts.splice(i, 1)
}
function add(item: Omit<ToastItem, 'id'>, ms: number): void {
  const id = ++seq
  toasts.push({ id, ...item })
  setTimeout(() => dropToast(id), ms)
}
export const showToast = (text: string, tone: ToastItem['tone'] = 'info', ms = 2400): void => add({ text, tone }, ms)
/** 收到訊息的橫幅。同一個人又傳來時，換掉上一則。 */
export function showMessage(from: ToastFrom, text: string): void {
  for (const old of toasts.filter((t) => t.from?.name === from.name)) dropToast(old.id)
  add({ text, tone: 'info', from }, LONGER)
}
