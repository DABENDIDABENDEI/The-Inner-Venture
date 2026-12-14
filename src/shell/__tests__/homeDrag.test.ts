import { mount } from '@vue/test-utils'
import { h, ref, nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { moveItem, useHomeDrag } from '../composables/useHomeDrag'
import { itemKey, layout } from '../layout/layoutStore'

const initial = JSON.stringify(layout.pages)
const keys = (i = 1) => layout.pages[i].items.map(itemKey)

afterEach(() => { layout.pages = JSON.parse(initial) })

describe('桌面拖動', () => {
  it('往右一格再往左拖回，兩次都落在指定位置', () => {
    const before = keys()
    moveItem(before[2], 1, before[3])
    expect(keys().slice(2, 4)).toEqual([before[3], before[2]])
    moveItem(before[2], 1, before[3])
    expect(keys()).toEqual(before)
  })

  it('可以拖到最後一格，其他圖示保持相對順序', () => {
    const before = keys()
    moveItem(before[2], 1, before[before.length - 1])
    expect(keys()).toEqual([...before.slice(0, 2), ...before.slice(3), before[2]])
  })

  it('跨頁後還能繼續移動，沒有重複圖示', () => {
    const key = keys()[2]
    const right = keys(2)
    moveItem(key, 2, null)
    expect(keys(2)).toEqual([...right, key])
    moveItem(key, 2, right[0])
    expect(keys(2)).toEqual([key, ...right])
    expect(keys()).not.toContain(key)
  })
})

it('長按換成編輯節點後仍能攔截原來的觸控，取消時解除監聽', async () => {
  const editing = ref(false)
  const pager = ref<HTMLElement | null>(null)
  const wrapper = mount({
    setup() {
      const drag = useHomeDrag(editing, pager, ref(1), () => {})
      return () => h('div', { ref: pager, onPointerdown: drag.onPointerdown }, [
        h('section', { class: 'page' }, [
          h(editing.value ? 'div' : 'a', { 'data-home-key': 'app:worldbook' }),
        ]),
      ])
    },
  }, { attachTo: document.body })
  try {
    const original = wrapper.get('a').element
    const down = new MouseEvent('pointerdown', { bubbles: true })
    original.dispatchEvent(Object.assign(down, { isPrimary: true, pointerId: 1 }))
    const pan = () => original.dispatchEvent(new Event('touchmove', { bubbles: true, cancelable: true }))
    expect(pan()).toBe(true)
    editing.value = true
    await nextTick()
    expect(original.isConnected).toBe(false)
    expect(pan()).toBe(false)
    window.dispatchEvent(Object.assign(new Event('pointercancel'), { pointerId: 1 }))
    expect(pan()).toBe(true)
  } finally {
    wrapper.unmount()
  }
})
