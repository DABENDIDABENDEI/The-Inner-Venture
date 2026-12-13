// 把使用者的 CSS 放進頁面：每個項目自己的 CSS ＋ 整頁的進階 CSS。不放在任何 layer 裡，所以一定贏。
// 安全模式打開時全部拿掉。
import { watchEffect } from 'vue'
import { itemStyles, safeMode, userCss } from './store'
import { cssAttr, sanitizeDecls, sanitizeSheet } from './styleModel'

function itemRules(): string {
  return Object.entries(itemStyles)
    .filter(([, s]) => s.css && s.css.trim())
    .map(([key, s]) => `[data-home-key="${cssAttr(key)}"] [data-part="item-box"] { ${sanitizeDecls(s.css ?? '')} }`)
    .join('\n')
}

export function mountUserCss(doc: Document = document): void {
  const el = doc.createElement('style')
  el.id = 'baby-user-css'
  doc.head.appendChild(el)
  watchEffect(() => {
    el.textContent = safeMode.value ? '' : `${itemRules()}\n${sanitizeSheet(userCss.value)}`
  })
}
