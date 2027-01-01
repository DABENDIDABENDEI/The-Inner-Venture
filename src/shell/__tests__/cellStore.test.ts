// 手機桌面自由擺放：拖過的頁固定下來，其他東西不會自己重排。
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installed } from '@/core/feature'
import { resolveItems } from '../composables/useHomeItems'
import { addToPage, boardOf, isPlaced, keepPages, makeRoom, placeItem, resizeItem, tidyPage } from '../layout/cellStore'
import { itemKey, layout } from '../layout/layoutStore'

const initial = JSON.stringify(layout.pages)
const ids = ['a', 'b', 'c', 'd', 'e', 'f']
installed.value = [
  ...ids.map((id) => ({ id, name: id, icon: 'star', homeIcon: { screen: 'home' } })),
  { id: 'w', name: 'w', icon: 'star', widgets: [{ id: 'x', size: '2x2', sizes: ['4x1'], component: async () => ({}) }] },
] as never
const at = (key: string) => { for (const [i, p] of layout.pages.entries()) { const s = boardOf(resolveItems(p.items)).get(key); if (s) return [i, s.c, s.r] } return undefined }
const main = () => layout.pages[1]

beforeEach(() => {
  layout.pages[1].items = [{ kind: 'widget', feature: 'w', widget: 'x' }, ...ids.map((feature) => ({ kind: 'app' as const, feature }))]
  layout.pages[2].items = []
})
afterEach(() => { layout.pages = JSON.parse(initial) })

describe('自由擺放', () => {
  it('放到空格，其他不動，留下空格', () => {
    expect(at('app:c')).toEqual([1, 2, 1])
    expect(isPlaced(main())).toBe(false)
    expect(placeItem('app:c', main(), { c: 3, r: 4 })).toBe(true)
    expect([at('app:c'), at('app:a'), at('app:d'), at('app:f')]).toEqual([[1, 3, 4], [1, 2, 0], [1, 3, 1], [1, 1, 2]])
    expect(isPlaced(main())).toBe(true)
  })
  it('拖到別頁，原本那頁的空格留著；放回去就和原本一樣', () => {
    const back = keepPages()
    const before = JSON.stringify(layout.pages)
    placeItem('app:a', layout.pages[2], { c: 1, r: 2 })
    expect([at('app:a'), at('app:b')]).toEqual([[2, 1, 2], [1, 3, 0]])
    back()
    expect(JSON.stringify(layout.pages)).toBe(before)
  })
  it('新增補進空格；拉寬時旁邊的往下移', () => {
    placeItem('app:a', layout.pages[2], { c: 0, r: 0 })
    main().items = main().items.filter((it) => itemKey(it) !== 'app:b')
    addToPage({ kind: 'app', feature: 'b' }, 'main')
    expect(at('app:b')).toEqual([1, 2, 0])
    resizeItem('widget:w/x', '4x1')
    expect([at('widget:w/x'), at('app:b')]).toEqual([[1, 0, 0], [1, 2, 1]])
  })
  it('放不下時先收空白列，再擠到下一頁；自動排列後沒有空格', () => {
    placeItem('app:f', main(), { c: 0, r: 5 })
    makeRoom(1, 'app:f')
    expect(at('app:f')).toEqual([1, 0, 4])
    makeRoom(1, 'app:f')
    makeRoom(1, 'app:f')
    expect(at('app:f')).toEqual([2, 0, 0])
    tidyPage(main())
    expect(isPlaced(main())).toBe(false)
    expect(main().items.map(itemKey)).toEqual(['widget:w/x', 'app:a', 'app:b', 'app:c', 'app:d', 'app:e'])
  })
})
