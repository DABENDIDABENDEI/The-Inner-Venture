// 拖右下角改尺寸：依手指移動量挑最接近的尺寸；存著的尺寸不支援時回到預設。
import { describe, expect, it } from 'vitest'
import { pickSize, type Geometry } from '../composables/useWidgetResize'
import { sizesOf } from '../composables/useHomeItems'
import type { WidgetSize } from '@/core/feature'

// 390 寬的手機：一欄約 78、欄距 12、一列約 84。
const half: Geometry = { colW: 78, gap: 12, rowH: 84, w: 168, h: 168, room: 200 }
const full: Geometry = { ...half, w: 350, h: 180 }
const all: WidgetSize[] = ['4x2', '2x2', '4x1']

describe('pickSize', () => {
  it('不動就維持原本的尺寸', () => {
    expect(pickSize(all, '4x2', full, 0, 0)).toBe('4x2')
    expect(pickSize(['2x2', '4x2'], '2x2', half, 0, 0)).toBe('2x2')
  })
  it('半排往右拉超過半個半排變整排；右邊沒空間時拉一點點就算', () => {
    expect(pickSize(['2x2', '4x2'], '2x2', half, 60, 0)).toBe('2x2')
    expect(pickSize(['2x2', '4x2'], '2x2', half, 100, 0)).toBe('4x2')
    expect(pickSize(['2x2', '4x2'], '2x2', { ...half, room: 24 }, 16, 0)).toBe('4x2')
  })
  it('整排往左拉回來變半排', () => {
    expect(pickSize(all, '4x2', full, -120, 0)).toBe('2x2')
  })
  it('往上拉變矮、往下拉變高，挑最接近的列數', () => {
    expect(pickSize(all, '4x2', full, 0, -110)).toBe('4x1')
    expect(pickSize(['4x4', '4x2', '2x2'], '4x2', full, 0, 170)).toBe('4x4')
  })
  it('想要的寬度沒有可用尺寸時，用另一種寬度裡最接近的', () => {
    expect(pickSize(['4x1', '2x2'], '4x1', { ...full, h: 70 }, -150, 0)).toBe('2x2')
    expect(pickSize(['4x1', '2x2'], '2x2', half, 0, 0)).toBe('2x2')
  })
})

describe('sizesOf', () => {
  it('預設尺寸排第一、不重複', () => {
    expect(sizesOf({ id: 'x', size: '4x2', sizes: ['2x2', '4x2', '4x1'], component: async () => ({ default: {} }) })).toEqual(['4x2', '2x2', '4x1'])
    expect(sizesOf({ id: 'x', size: '2x2', component: async () => ({ default: {} }) })).toEqual(['2x2'])
  })
})

describe('resolveItems 的尺寸', () => {
  it('存著的尺寸可以用就用，不支援就回到預設', async () => {
    const { resolveItems } = await import('../composables/useHomeItems')
    const { installFeatures } = await import('@/core/feature')
    await installFeatures([{
      id: 'notes', name: 'notes.name', icon: 'edit',
      widgets: [{ id: 'latest', size: '2x2', sizes: ['4x2'], component: async () => ({ default: {} }) }],
    }])
    const [ok] = resolveItems([{ kind: 'widget', feature: 'notes', widget: 'latest', size: '4x2' }])
    const [bad] = resolveItems([{ kind: 'widget', feature: 'notes', widget: 'latest', size: '4x4' }])
    expect(ok?.kind === 'widget' && ok.size).toBe('4x2')
    expect(bad?.kind === 'widget' && bad.size).toBe('2x2')
  })
})
