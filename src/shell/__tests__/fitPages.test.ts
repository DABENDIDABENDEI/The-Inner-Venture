// 桌面排版重算：改間距會觸發 ResizeObserver 再算一次，所以同樣的畫面再算幾次都不能動，不然圖示會一直上下跳。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fitPage } from '../composables/useFitPages'

// jsdom 沒有版面，這裡照主頁的樣子算：三列、原本列距 11、列高共 300，頁面內容從 100 開始、底部內距 8。
let pageHeight = 0
let page: HTMLElement
let grid: HTMLElement
const extra = () => parseFloat(grid.style.getPropertyValue('--row-extra')) || 0
const bottom = () => 100 + 300 + 2 * (11 + extra())

beforeEach(() => {
  pageHeight = 600
  page = document.createElement('section')
  page.innerHTML = '<div class="grid"><a data-part="app-icon"></a></div>'
  grid = page.firstElementChild as HTMLElement
  const rect = (b: () => number) => () => ({ bottom: b(), height: b() }) as DOMRect
  page.getBoundingClientRect = rect(() => pageHeight)
  grid.getBoundingClientRect = rect(bottom)
  Object.defineProperties(page, {
    offsetHeight: { get: () => pageHeight }, clientHeight: { get: () => pageHeight },
    scrollHeight: { get: () => Math.max(pageHeight, bottom() + 8 - (page.dataset.fit ? 40 : 0)) },
  })
  vi.stubGlobal('getComputedStyle', (el: HTMLElement) => el === grid
    ? { rowGap: `${11 + extra()}px`, gridTemplateRows: '140px 80px 80px' } : { paddingBottom: '8px' })
})
afterEach(() => vi.unstubAllGlobals())

describe('桌面排版重算', () => {
  it('空位夠時列距補到 28', () => {
    fitPage(page)
    expect(extra()).toBe(17)
  })
  it('畫面沒變時再算一次，不碰任何樣式', () => {
    fitPage(page)
    const set = vi.spyOn(grid.style, 'setProperty')
    const remove = vi.spyOn(grid.style, 'removeProperty')
    for (let i = 0; i < 3; i++) fitPage(page)
    expect(set).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
    expect(extra()).toBe(17)
  })
  it('頁面變矮就把加的列距收回來，變高再補上', () => {
    fitPage(page)
    pageHeight = 450
    fitPage(page)
    expect(extra()).toBe(10)
    pageHeight = 425
    fitPage(page)
    expect(extra()).toBe(0)
    expect(page.dataset.fit).toBe('tight')
    pageHeight = 600
    fitPage(page)
    expect(extra()).toBe(17)
    expect(page.dataset.fit).toBeUndefined()
  })
  it('圖示都搬走以後不留下多的列距', () => {
    fitPage(page)
    grid.replaceChildren()
    fitPage(page)
    expect(extra()).toBe(0)
  })
})
