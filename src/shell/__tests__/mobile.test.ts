import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { h, ref } from 'vue'
import { useEscape } from '@/ui/composables/useEscape'
import { useLongPress } from '../composables/useLongPress'
import { protectedTarget } from '../composables/useSwipeBack'
import { shouldBlock } from '../composables/useOverscrollGuard'
import { useViewport } from '../composables/useViewport'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('行動版互動', () => {
  it('鍵盤只縮一次，瀏覽器縮放時保留布局尺寸', () => {
    vi.useFakeTimers()
    const vv = Object.assign(new EventTarget(), { height: 844, scale: 1, offsetTop: 0 })
    vi.stubGlobal('visualViewport', vv)
    vi.stubGlobal('innerHeight', 844)
    const wrapper = mount({
      setup() {
        useViewport()
        return () => h('textarea')
      },
    }, { attachTo: document.body })
    const root = document.documentElement
    const value = (key: string) => root.style.getPropertyValue('--' + key)
    function resize(height: number, scale = 1) {
      Object.assign(vv, { height, scale })
      vv.dispatchEvent(new Event('resize'))
      vi.advanceTimersByTime(40)
    }
    resize(790)
    expect(value('keyboard-height')).toBe('0px')
    wrapper.get('textarea').element.focus()
    resize(420)
    expect(value('keyboard-height')).toBe('424px')
    expect(value('app-height')).toBe('420px')
    resize(210, 2)
    expect(value('app-height')).toBe('420px')
    resize(844)
    expect(value('keyboard-height')).toBe('0px')
    expect(value('app-height')).toBe('844px')
    wrapper.unmount()
    expect(value('app-height')).toBe('')
  })

  it('Esc 每次只關最上層', () => {
    const sheet = ref(true)
    const dialog = ref(false)
    mount({
      setup() {
        useEscape(sheet)
        useEscape(dialog)
        return () => null
      },
    })
    dialog.value = true
    const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    escape()
    expect(dialog.value).toBe(false)
    expect(sheet.value).toBe(true)
    escape()
    expect(sheet.value).toBe(false)
  })

  it('保護巢狀手勢、編輯欄和橫向捲動', () => {
    const parent = document.createElement('div')
    const child = parent.appendChild(document.createElement('span'))
    expect(protectedTarget(child)).toBe(false)
    for (const attr of ['data-no-swipe-back', 'data-swipeable', 'data-draggable', 'data-scrollable', 'data-gesture-lock', 'contenteditable']) {
      parent.setAttribute(attr, '')
      expect(protectedTarget(child)).toBe(true)
      parent.removeAttribute(attr)
    }
    document.body.appendChild(parent)
    parent.style.overflowX = 'auto'
    Object.defineProperty(parent, 'scrollWidth', { value: 500 })
    expect(protectedTarget(child)).toBe(true)
    expect(protectedTarget(document.createElement('textarea'))).toBe(true)
    parent.remove()
  })

  it('沒有東西可捲或已捲到邊時，擋住整頁被拖動', () => {
    const log = document.body.appendChild(document.createElement('div'))
    const bubble = log.appendChild(document.createElement('p'))
    // 內容沒有超出：上下拖都會拖到整頁，要擋。
    expect(shouldBlock(bubble, 0, 30)).toBe(true)
    expect(shouldBlock(bubble, 0, -30)).toBe(true)
    log.style.overflowY = 'auto'
    Object.defineProperties(log, { scrollHeight: { value: 900 }, clientHeight: { value: 400 }, scrollTop: { value: 0, writable: true } })
    // 在最上面：往下拖（看更上面）沒得捲要擋，往上拖可以捲。
    expect(shouldBlock(bubble, 0, 30)).toBe(true)
    expect(shouldBlock(bubble, 0, -30)).toBe(false)
    log.scrollTop = 200
    expect(shouldBlock(bubble, 0, 30)).toBe(false)
    log.scrollTop = 500
    expect(shouldBlock(bubble, 0, -30)).toBe(true)
    // 橫向拖曳看橫向能不能捲；滑桿等控制元件不擋。
    expect(shouldBlock(bubble, 30, 2)).toBe(true)
    const slider = log.appendChild(document.createElement('input'))
    slider.type = 'range'
    expect(shouldBlock(slider, 30, 0)).toBe(false)
    expect(shouldBlock(bubble, 0, 0)).toBe(false)
    log.remove()
  })

  it('長按在移動、多指、中斷及卸載後取消', () => {
    vi.useFakeTimers()
    const fire = vi.fn()
    const wrapper = mount({
      setup() {
        const press = useLongPress(fire)
        return () => h('button', { onPointerdown: press.onPointerdown })
      },
    }, { attachTo: document.body })
    function down() {
      wrapper.element.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, button: 0 }))
    }
    for (const event of [
      new PointerEvent('pointermove', { clientX: 13 }), new PointerEvent('pointerdown', { isPrimary: false }),
      new Event('pointercancel'), new Event('pointerup'), new Event('blur'), new Event('scroll'),
    ]) {
      down()
      window.dispatchEvent(event)
      vi.advanceTimersByTime(600)
      expect(fire).not.toHaveBeenCalled()
    }
    down()
    vi.advanceTimersByTime(500)
    expect(fire).toHaveBeenCalledTimes(1)
    down()
    wrapper.unmount()
    vi.advanceTimersByTime(600)
    expect(fire).toHaveBeenCalledTimes(1)
  })
})
