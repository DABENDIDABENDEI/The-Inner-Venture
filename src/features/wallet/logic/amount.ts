/** 金額輸入框打的字：只留數字和一個小數點，最多兩位小數。 */
export const cleanAmount = (text: string): string => /^\d*(?:\.\d{0,2})?/.exec(text.replace(/[，,\s]/g, '').replace(/^\./, '0.'))?.[0] ?? ''
/** 接在 input 事件上：改掉打錯的，回傳留下的。 */
export function typedAmount(e: Event): string {
  const el = e.target as HTMLInputElement
  el.value = cleanAmount(el.value)
  return el.value
}
