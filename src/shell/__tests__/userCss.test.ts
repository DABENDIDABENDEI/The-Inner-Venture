import { describe, expect, it } from 'vitest'
import { rootVars } from '../customize/userCss'

describe('自訂 CSS 的變數', () => {
  it('寫在 :root 的變數在畫面裡再寫一次，其他屬性不動', () => {
    expect(rootVars(":root[data-theme='dark'] { --accent: #B8F0FF; color: red }"))
      .toBe(":root[data-theme='dark'] :is([data-look] > [data-part=\"phone\"], [data-look] > [data-part=\"phone\"] [data-screen]) { --accent: #B8F0FF }")
    expect(rootVars(':root { --a: 1; --b: url(x) }')).toContain('{ --a: 1; --b: url(x) }')
  })
  it('沒有變數、註解掉的、寫在別處的都不管', () => {
    expect(rootVars('/* :root { --a: 1 } */ .x { --a: 1 } :root { color: red }')).toBe('')
  })
})
