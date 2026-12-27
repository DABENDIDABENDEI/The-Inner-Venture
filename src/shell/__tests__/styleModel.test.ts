import { describe, expect, it } from 'vitest'
import zh from '../locales/zh-CN.json'
import { baseStyle, SWATCHES, hexA, sanitizeDecls, sanitizeSheet, styleVars, tileAttrs } from '../customize/styleModel'

describe('styleModel', () => {
  it('每個色票都有名稱，讀屏才唸得出來', () => {
    const names = Object.keys(zh.shell.edit.colors)
    expect(Object.values(SWATCHES).flat().filter((c) => !names.includes(c.slice(1)))).toEqual([])
  })
  it('hexA 轉成 rgba，壞掉的顏色當白色', () => {
    expect(hexA('#FFC6DD', 0.5)).toBe('rgba(255, 198, 221, 0.5)')
    expect(hexA('oops', 2)).toBe('rgba(255, 255, 255, 1)')
  })
  it('沒改過就不輸出變數，跟隨主題', () => {
    expect(styleVars({})).toEqual({})
  })
  it('改過就算出邊框、圓角、底色、發光', () => {
    const v = styleVars({ bw: 2, radius: 30, fill: 'solid', alpha: 50, tint: '#121A3E', bc: '#C8D7FF', glow: 8 })
    expect(v['--it-bw']).toBe('2px')
    expect(v['--it-bc']).toBe('rgba(200, 215, 255, 0.6)')
    expect(v['--it-radius']).toBe('30px')
    expect(v['--it-bg']).toBe('rgba(18, 26, 62, 0.5)')
    expect(v['--it-shadow']).toContain('0 0 8px')
  })
  it('只改一項時，其他部分維持預設的平面底色和發光外框', () => {
    const v = styleVars({ radius: 30 })
    expect(v['--it-shadow']).toContain('0 0 10px')
    expect(styleVars({ glow: 0 })['--it-shadow']).toBe('none')
    expect(v['--it-bg']).toBe(hexA(baseStyle().tint, baseStyle().alpha / 100))
    expect(v['--it-bc']).toBe('rgba(200, 215, 255, 0.6)')
  })
  it('質感和透明度掛在圖示底板上，不會動到顏色邊框；怪的值不採用', () => {
    expect(styleVars({ mat: 'drop', fade: 40 })).toEqual({})
    expect(tileAttrs({ mat: 'drop', fade: 40 }, 'green', true)).toEqual({ 'data-mat': 'drop', 'data-tone': 'green', 'data-drawn': '', style: { opacity: 0.6 } })
    expect(tileAttrs({ mat: 'auto', fade: 0 })).toEqual({})
    expect(tileAttrs({ mat: 'x' as never, fade: 999 })).toEqual({ style: { opacity: expect.closeTo(0.2) } })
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
