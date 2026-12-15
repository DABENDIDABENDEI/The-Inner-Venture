import { describe, expect, it } from 'vitest'
import { baseStyle, hexA, sanitizeDecls, sanitizeSheet, styleVars } from '../customize/styleModel'

describe('styleModel', () => {
  it('hexA 轉成 rgba，壞掉的顏色當白色', () => {
    expect(hexA('#FFC6DD', 0.5)).toBe('rgba(255, 198, 221, 0.5)')
    expect(hexA('oops', 2)).toBe('rgba(255, 255, 255, 1)')
  })
  it('沒改過就不輸出變數，跟隨主題', () => {
    expect(styleVars({}, 'app')).toEqual({})
  })
  it('改過就算出邊框、圓角、底色、發光', () => {
    const v = styleVars({ bw: 2, radius: 30, fill: 'solid', alpha: 50, tint: '#121A3E' }, 'app')
    expect(v['--it-bw']).toBe('2px')
    expect(v['--it-bc']).toBe('rgba(200, 215, 255, 0.6)')
    expect(v['--it-radius']).toBe('30px')
    expect(v['--it-bg']).toBe('rgba(18, 26, 62, 0.5)')
    expect(v['--it-shadow']).toContain('0 0 8px')
  })
  it('組件的預設比 App 大一點', () => {
    expect(baseStyle('widget').radius).toBeGreaterThan(baseStyle('app').radius)
  })
  it('單項 CSS 不能跳出區塊或載入外部資源', () => {
    const out = sanitizeDecls('color: red; } body { display:none } @import "x"; background: url(http://x)')
    expect(out).not.toMatch(/[{}@]/)
    expect(out).not.toMatch(/url\(/)
  })
  it('整頁 CSS 拿掉 </style> 和 @import', () => {
    expect(sanitizeSheet('@import url(x); a{} </style><script>')).toBe(' a{} ><script>')
  })
})

describe('舊版的組件縮放', () => {
  it('讀進來時丟掉 size，只剩它的項目當成沒改過', async () => {
    const { dropLegacySize } = await import('../customize/store')
    const saved = { 'widget:a/b': { size: 's' }, 'app:c': { size: 'm', bw: 2 } } as Parameters<typeof dropLegacySize>[0]
    expect(dropLegacySize(saved)).toEqual({ 'app:c': { bw: 2 } })
  })
})
