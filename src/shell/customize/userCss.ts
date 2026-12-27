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

const PHONE = '[data-look] > [data-part="phone"]'
/** 套組的顏色變數定在畫面上，會蓋過使用者寫在 :root 的。把那些變數在畫面裡再寫一次，改一個變數就能換整套顏色。玻璃的外框沒有 data-look，不受影響。 */
export function rootVars(css: string): string {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(:root(?:\[[^\]]*\])*)\s*\{([^{}]*)\}/g)].map(([, root, body]) => {
    const vars = body.split(';').map((d) => d.trim()).filter((d) => d.startsWith('--'))
    return vars.length ? `${root} :is(${PHONE}, ${PHONE} [data-screen]) { ${vars.join('; ')} }` : ''
  }).filter(Boolean).join('\n')
}

export function mountUserCss(doc: Document = document): void {
  const el = doc.createElement('style')
  el.id = 'baby-user-css'
  doc.head.appendChild(el)
  watchEffect(() => {
    const sheet = sanitizeSheet(userCss.value)
    // 補上的那段放前面，使用者自己針對畫面寫的才會贏。
    el.textContent = safeMode.value ? '' : [rootVars(sheet), itemRules(), sheet].filter(Boolean).join('\n')
  })
}
