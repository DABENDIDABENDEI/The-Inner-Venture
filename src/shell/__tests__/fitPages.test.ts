// 桌面怎麼排進一屏：算法，以及「重算不會動到自己」。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fitPage } from '../composables/useFitPages'
import { planPage, type PageSizes } from '../layout/fitPlan'

const sizes = (over: Partial<PageSizes> = {}): PageSizes =>
  ({ room: 515, headers: [120, 75, 47], headGap: 10, rows: [148, 81, 81], gap: 11, spread: true, ...over })

describe('planPage', () => {
  it('有空位時分給各列，列距最多到 28', () => {
    expect(planPage(sizes())).toEqual({ level: '', extra: 17, fits: true })
    expect(planPage(sizes({ room: 482 }))).toEqual({ level: '', extra: 10, fits: true })
  })
  it('只有組件的頁不分', () => expect(planPage(sizes({ spread: false })).extra).toBe(0))
  it('放不下時依序收緊時鐘，再縮列距，還是不行才說放不下', () => {
    expect(planPage(sizes({ room: 440 }))).toMatchObject({ level: 'tight', fits: true })
    expect(planPage(sizes({ room: 395 }))).toMatchObject({ level: 'tighter', fits: true })
    expect(planPage(sizes({ room: 380 }))).toEqual({ level: 'tighter', extra: -5, fits: true })
    expect(planPage(sizes({ room: 370 }))).toEqual({ level: 'tighter', extra: 0, fits: false })
  })
  it('半排組件佔的兩列合起來算一個組件高，中間不算列距', () => {
    expect(planPage(sizes({ rows: [74, 74, 81, 81], gaps: 2 }))).toEqual(planPage(sizes()))
  })
  it('空白頁', () => expect(planPage(sizes({ rows: [], headers: [38] }))).toEqual({ level: '', extra: 0, fits: true }))
})

describe('fitPage', () => {
  let page: HTMLElement
  let grid: HTMLElement
  let height = 0
  beforeEach(() => {
    height = 531
    page = document.createElement('section')
    page.innerHTML = '<div class="probe"><header></header><header></header><header></header></div><header></header><div class="grid"><a data-part="app-icon"></a></div>'
    grid = page.querySelector('.grid')!
    Object.defineProperty(page, 'clientHeight', { get: () => height })
    page.querySelectorAll('.probe > header').forEach((h, i) => Object.defineProperty(h, 'offsetHeight', { value: [120, 75, 47][i] }))
    // 看得到的大時鐘和格子的高度會隨結果改變，讀了就會自己觸發自己。
    const trap = (el: Element, key: string) => Object.defineProperty(el, key, { get: () => { throw new Error(`不能讀 ${key}`) } })
    for (const el of [page.querySelector(':scope > header')!, grid]) for (const key of ['offsetHeight', 'clientHeight', 'scrollHeight', 'getBoundingClientRect']) trap(el, key)
    trap(page, 'scrollHeight')
    vi.stubGlobal('getComputedStyle', (el: HTMLElement) => el === grid
      ? { marginTop: '10px', gridTemplateRows: '148px 81px 81px', get rowGap() { throw new Error('不能讀 rowGap') } }
      : { paddingTop: '8px', paddingBottom: '8px', rowGap: '11px', getPropertyValue: () => '' })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('只讀不受結果影響的尺寸，重算時什麼都不寫', async () => {
    fitPage(page)
    expect(grid.style.getPropertyValue('--row-extra')).toBe('17px')
    const seen = vi.fn()
    const watcher = new MutationObserver(seen)
    watcher.observe(page, { attributes: true, subtree: true })
    for (let i = 0; i < 3; i++) fitPage(page)
    await Promise.resolve()
    expect(seen).not.toHaveBeenCalled()
  })
  it('變矮再變高會回到原樣', () => {
    fitPage(page)
    height = 400
    fitPage(page)
    expect(page.dataset.fit).toBe('tighter')
    expect(grid.style.getPropertyValue('--row-extra')).toBe('-3px')
    height = 531
    fitPage(page)
    expect(page.dataset.fit).toBeUndefined()
    expect(grid.style.getPropertyValue('--row-extra')).toBe('17px')
  })
})
