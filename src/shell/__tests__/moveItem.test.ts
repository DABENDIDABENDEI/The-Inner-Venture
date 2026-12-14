// 拖動換位置：被拖的那一格要剛好佔到手指下那一格原本的位置（往前、往後都一樣），換頁時放到最後。
import { beforeEach, describe, expect, it } from 'vitest'
import { moveItem } from '../composables/useHomeDrag'
import { itemKey, layout } from '../layout/layoutStore'

const main = () => layout.pages[1].items.map(itemKey)

beforeEach(() => {
  layout.pages[1].items = ['a', 'b', 'c', 'd', 'e'].map((feature) => ({ kind: 'app', feature }))
  layout.pages[2].items = [{ kind: 'app', feature: 'x' }]
})

describe('moveItem', () => {
  it('往前拖：放在目標前面', () => {
    moveItem('app:d', 1, 'app:b')
    expect(main()).toEqual(['app:a', 'app:d', 'app:b', 'app:c', 'app:e'])
  })
  it('往後拖：放在目標後面，佔到目標原本的位置', () => {
    moveItem('app:b', 1, 'app:d')
    expect(main()).toEqual(['app:a', 'app:c', 'app:d', 'app:b', 'app:e'])
  })
  it('拖到別頁：放到那一頁的最後', () => {
    moveItem('app:c', 2, null)
    expect(main()).toEqual(['app:a', 'app:b', 'app:d', 'app:e'])
    expect(layout.pages[2].items.map(itemKey)).toEqual(['app:x', 'app:c'])
  })
  it('拖到別頁的某一格前面', () => {
    moveItem('app:a', 2, 'app:x')
    expect(layout.pages[2].items.map(itemKey)).toEqual(['app:a', 'app:x'])
  })
})
