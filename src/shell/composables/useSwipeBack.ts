import { onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { topLayer } from '@/ui/composables/useEscape'
import { platform } from '@/core/platform'

const protectedArea = [
  'input', 'textarea', 'select', 'canvas', 'video', 'audio', '[contenteditable]', '[role=slider]',
  '[draggable=true]', '[data-no-swipe-back]', '[data-draggable]', '[data-swipeable]',
  '[data-scrollable]', '[data-gesture-lock]', '[data-part=lock-screen]', '.carousel', '.swiper',
].join(',')

export function protectedTarget(target: Element) {
  if (target.closest(protectedArea) || window.getSelection()?.toString()) return true
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true
  }
  return false
}

type Drag = {
  node: HTMLElement
  x: number
  y: number
  vertical: boolean
  frame: number
  active: boolean
  distance: number
  layer: ReturnType<typeof topLayer>
}

function begin(target: EventTarget | null, point: { clientX: number; clientY: number }): Drag | undefined {
  if (!(target instanceof Element) || (window.visualViewport?.scale ?? 1) !== 1) return
  const phone = target.closest('[data-part=phone]')
  if (!phone) return
  const layer = topLayer()
  const vertical = !!layer && !!target.closest('[data-sheet-handle]') && !target.closest('button')
  const rect = phone.getBoundingClientRect()
  const edge = Math.min(48, Math.max(24, rect.width * 0.09))
  if (!vertical && point.clientX - rect.left > edge) return
  if (protectedTarget(target)) return
  const selector = layer
    ? '.overlay-layer:not([inert]) [aria-modal=true], [data-back-panel]:not([inert] *)'
    : '[data-screen]:not([data-screen=home])'
  const node = phone.querySelector<HTMLElement>(selector)
  if (!node) return
  return { node, x: point.clientX, y: point.clientY, vertical, frame: 0, active: false, distance: 0, layer }
}

function move(d: Drag, point: { clientX: number; clientY: number }, event: Event) {
  const dx = point.clientX - d.x
  const dy = point.clientY - d.y
  const [main, cross] = d.vertical ? [dy, dx] : [dx, dy]
  if (!d.active) {
    if (Math.hypot(dx, dy) < 10) return
    if (main < 1.2 * Math.abs(cross) || !event.cancelable || window.getSelection()?.toString()) return false
    d.active = true
  }
  if (event.cancelable) event.preventDefault()
  d.distance = Math.max(0, main)
  if (d.frame) return
  d.frame = requestAnimationFrame(() => {
    d.frame = 0
    const offset = Math.min(d.distance, 80) + Math.max(0, d.distance - 80) * 0.35
    d.node.style.transition = 'none'
    d.node.style.transform = d.vertical ? `translate3d(0,${offset}px,0)` : `translate3d(${offset}px,0,0)`
    d.node.toggleAttribute('data-swipe-ready', d.distance >= 80)
  })
}

function settle(d: Drag, commit: boolean) {
  const el = d.node
  el.removeAttribute('data-swipe-ready')
  el.style.removeProperty('transition')
  const from = el.style.transform
  el.style.removeProperty('transform')
  if (commit && d.distance >= 80 && el.isConnected && d.layer === topLayer()) {
    platform.vibrate(35)
    if (d.layer) d.layer.value = false
    else {
      el.querySelector<HTMLElement>('[data-back]')?.click()
    }
  } else if (from && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.animate([{ transform: from }, { transform: 'translate3d(0,0,0)' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }
}

export function useSwipeBack() {
  const router = useRouter()
  const controller = new AbortController()
  let drag: Drag | undefined
  let suppress = 0

  function start(target: EventTarget | null, point: MouseEvent | Touch) {
    if (drag) {
      cancel()
      return false
    }
    suppress = 0
    drag = begin(target, point)
    return !!drag
  }
  function track(point: MouseEvent | Touch, event: Event) {
    if (drag && move(drag, point, event) === false) cancel()
  }
  function finish(commit: boolean) {
    const current = drag
    drag = undefined
    if (!current?.active) return
    cancelAnimationFrame(current.frame)
    suppress = performance.now() + 400
    settle(current, commit)
  }
  function cancel() { finish(false) }
  function click(e: MouseEvent) {
    if (e.detail && performance.now() < suppress) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  }
  bindSwipe(controller, start, track, finish, cancel, click)
  const removeGuard = router.beforeEach((to, from) => {
    cancel()
    const layer = topLayer()
    // On popstate the browser URL has changed before Vue Router runs its guards.
    if (layer && to.fullPath !== from.fullPath && history.state?.current === to.fullPath) {
      layer.value = false
      return false
    }
  })
  onBeforeUnmount(() => {
    cancel()
    controller.abort()
    removeGuard()
  })
}

function bindSwipe(
  controller: AbortController,
  begin: (target: EventTarget | null, point: MouseEvent | Touch) => boolean,
  move: (point: MouseEvent | Touch, event: Event) => void,
  finish: (commit: boolean) => void,
  cancel: () => void,
  click: (e: MouseEvent) => void,
) {
  // Touch events allow native vertical scrolling and pinch zoom until direction locks.
  onMounted(() => {
    const options = { capture: true, signal: controller.signal }
    function touchMove(e: TouchEvent) {
      if (e.touches.length === 1) move(e.touches[0], e)
      else cancel()
    }
    function touchEnd(e: TouchEvent) {
      document.removeEventListener('touchmove', touchMove, true)
      finish(e.type === 'touchend')
    }
    document.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return cancel()
      if (begin(e.target, e.touches[0])) {
        document.addEventListener('touchmove', touchMove, { ...options, passive: false })
      }
    }, { ...options, passive: true })
    document.addEventListener('touchend', touchEnd, options)
    document.addEventListener('touchcancel', touchEnd, options)
    document.addEventListener('pointerdown', e => {
      if (!e.isPrimary) cancel()
      else if (e.pointerType !== 'touch' && e.button === 0) begin(e.target, e)
    }, options)
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch' && e.buttons === 1) move(e, e)
    }, options)
    document.addEventListener('pointerup', e => {
      if (e.pointerType !== 'touch') finish(true)
    }, options)
    document.addEventListener('pointercancel', e => {
      if (e.pointerType !== 'touch') cancel()
    }, options)
    document.addEventListener('click', click, options)
    window.addEventListener('blur', cancel, options)
    window.addEventListener('resize', cancel, options)
    document.addEventListener('visibilitychange', cancel, options)
  })
}
