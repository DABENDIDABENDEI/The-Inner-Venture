import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useHomeMouse } from '../composables/useHomeMouse'

function setup(opts: { blocked?: boolean; editing?: boolean } = {}) {
  const goTo = vi.fn()
  const enterEdit = vi.fn()
  const active = ref(1)
  let ctx!: ReturnType<typeof useHomeMouse>
  const Comp = defineComponent({
    setup() {
      const home = ref<HTMLElement | null>(null)
      const pager = ref<HTMLElement | null>(null)
      ctx = useHomeMouse({
        home, pager, active, goTo, count: () => 3, blocked: () => !!opts.blocked, editing: () => !!opts.editing, enterEdit,
      })
      return () => h('div', { ref: home }, [h('div', { ref: pager }, [h('section', { class: 'page' }, [h('input')])])])
    },
  })
  const w = mount(Comp, { attachTo: document.body })
  const page = w.element.querySelector('section') as HTMLElement
  const wheel = (deltaY: number, init: WheelEventInit = {}, target: Element = page) => {
    const e = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true, ...init })
    target.dispatchEvent(e)
    return e
  }
  return { w, page, goTo, enterEdit, wheel, ctx: () => ctx }
}

describe('主畫面滑鼠', () => {
  it('滾輪一格換一頁，同一串（慣性）只算一次', () => {
    const s = setup()
    const e = s.wheel(100)
    expect(e.defaultPrevented).toBe(true)
    for (let i = 0; i < 10; i++) s.wheel(30)
    expect(s.goTo).toHaveBeenCalledTimes(1)
    expect(s.goTo).toHaveBeenCalledWith(2, false)
    s.w.unmount()
  })

  it('小幅度累積到門檻才換頁，往上回上一頁', () => {
    const s = setup()
    s.wheel(-10)
    expect(s.goTo).not.toHaveBeenCalled()
    s.wheel(-35)
    expect(s.goTo).toHaveBeenCalledWith(0, false)
    s.w.unmount()
  })

  it('ctrl / shift、橫向、輸入框、被擋住時不攔截', () => {
    const s = setup()
    expect(s.wheel(100, { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(s.wheel(100, { shiftKey: true }).defaultPrevented).toBe(false)
    expect(s.wheel(10, { deltaX: 80 }).defaultPrevented).toBe(false)
    expect(s.wheel(100, {}, s.page.querySelector('input')!).defaultPrevented).toBe(false)
    expect(s.goTo).not.toHaveBeenCalled()
    s.w.unmount()
    const b = setup({ blocked: true })
    expect(b.wheel(100).defaultPrevented).toBe(false)
    b.w.unmount()
  })

  it('頁面內容可以直向捲動時交給原生捲動', () => {
    const s = setup()
    s.page.style.overflowY = 'auto'
    Object.defineProperty(s.page, 'scrollHeight', { value: 900 })
    Object.defineProperty(s.page, 'clientHeight', { value: 500 })
    expect(s.wheel(100).defaultPrevented).toBe(false)
    expect(s.goTo).not.toHaveBeenCalled()
    s.w.unmount()
  })

  it('滑鼠右鍵進入編輯，觸控長按的 contextmenu 不管', () => {
    const s = setup()
    const mouse = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    Object.defineProperty(mouse, 'target', { value: s.page })
    s.ctx().onContextmenu(mouse)
    expect(mouse.defaultPrevented).toBe(true)
    expect(s.enterEdit).toHaveBeenCalledTimes(1)
    const touch = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    Object.defineProperty(touch, 'target', { value: s.page })
    Object.defineProperty(touch, 'pointerType', { value: 'touch' })
    s.ctx().onContextmenu(touch)
    expect(s.enterEdit).toHaveBeenCalledTimes(1)
    s.w.unmount()
  })
})
