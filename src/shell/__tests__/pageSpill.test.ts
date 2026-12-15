// 放不下時擠到下一頁、沒有下一頁就加一頁；離開編輯時拿掉自動加出來的空白頁。
import { beforeEach, describe, expect, it } from 'vitest'
import { addItem, addPage, itemKey, layout, pruneEmptyPages, pushToNextPage, removeItem, setItemSize, widgetCount } from '../layout/layoutStore'
import { itemStyles, setItemStyle } from '../customize/store'

const app = (feature: string) => ({ kind: 'app' as const, feature })
const keys = (i: number) => layout.pages[i].items.map(itemKey)

beforeEach(() => {
  layout.pages = [
    { id: 'left', header: 'small-clock', items: [] },
    { id: 'main', header: 'big-clock', items: [app('a'), app('b'), app('c')] },
    { id: 'right', header: 'small-clock', items: [app('x')] },
  ]
})

describe('擠到下一頁', () => {
  it('擠到下一頁的最前面，順序不變', () => {
    pushToNextPage('app:c', 1)
    pushToNextPage('app:b', 1)
    expect(keys(1)).toEqual(['app:a'])
    expect(keys(2)).toEqual(['app:b', 'app:c', 'app:x'])
  })
  it('最後一頁放不下就自動加一頁', () => {
    pushToNextPage('app:x', 2)
    expect(layout.pages).toHaveLength(4)
    expect(layout.pages[3].id).toBe('p4')
    expect(keys(3)).toEqual(['app:x'])
  })
  it('新頁的 id 不會重複', () => {
    addPage()
    layout.pages.splice(3, 0, { id: 'p5', header: 'small-clock', items: [] })
    expect(layout.pages[addPage()].id).toBe('p6')
  })
})

describe('拿掉空白頁', () => {
  it('只拿掉自動加的空白頁，內建三頁就算是空的也留著', () => {
    addPage()
    const keep = addPage()
    layout.pages[keep].items.push(app('z'))
    pruneEmptyPages()
    expect(layout.pages.map((p) => p.id)).toEqual(['left', 'main', 'right', 'p5'])
  })
})

describe('新增', () => {
  it('組件放在這一頁最上面並記住選的尺寸，App 接在最後，重複的不加', () => {
    addItem({ kind: 'widget', feature: 'music', widget: 'now-playing', size: '2x2' }, 'main')
    addItem(app('d'), 'main')
    addItem(app('a'), 'main')
    expect(keys(1)).toEqual(['widget:music/now-playing', 'app:a', 'app:b', 'app:c', 'app:d'])
    expect(layout.pages[1].items[0]).toMatchObject({ size: '2x2' })
  })
})

describe('同一個組件放好幾份', () => {
  const music = { kind: 'widget' as const, feature: 'music', widget: 'now-playing' }
  it('第二份有自己的鍵，尺寸和外觀分開記', () => {
    const a = addItem(music, 'main')
    const b = addItem(music, 'main')
    expect(a).toBe('widget:music/now-playing')
    expect(b).toMatch(/^widget:music\/now-playing#\w+$/)
    expect(widgetCount('music', 'now-playing')).toBe(2)
    setItemSize(b, '2x2')
    expect(layout.pages[1].items.find((it) => itemKey(it) === a)).not.toHaveProperty('size')
    setItemStyle(b, { bw: 3 })
    removeItem(b)
    expect(itemStyles[b]).toBeUndefined()
    expect(keys(1)).toContain(a)
  })
})
