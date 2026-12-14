import { onMounted, onBeforeUnmount } from 'vue'

export function useViewport() {
  const root = document.documentElement
  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none'
  const vv = window.visualViewport
  const listeners = new AbortController()
  let frame = 0
  let settle = 0

  const update = createMeasurement(probe)
  function measure() {
    frame = 0
    update()
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(measure)
  }
  function refresh() {
    schedule()
    clearTimeout(settle)
    settle = window.setTimeout(schedule, 320)
  }
  onMounted(() => {
    document.body.append(probe)
    const options = { signal: listeners.signal }
    for (const event of ['resize', 'orientationchange', 'pageshow', 'focusin', 'focusout']) {
      window.addEventListener(event, refresh, options)
    }
    document.addEventListener('visibilitychange', refresh, options)
    vv?.addEventListener('resize', schedule, options)
    vv?.addEventListener('scroll', schedule, options)
    measure()
  })
  onBeforeUnmount(() => {
    listeners.abort()
    cancelAnimationFrame(frame)
    clearTimeout(settle)
    probe.remove()
    for (const key of ['app-height', 'app-width', 'app-offset', 'keyboard-height']) root.style.removeProperty('--' + key)
    root.removeAttribute('data-keyboard')
  })
}

function createMeasurement(probe: HTMLElement) {
  const root = document.documentElement
  const vv = window.visualViewport
  let baseline = 0
  let width = 0
  const written: Record<string, string> = {}
  return function measure() {
    // Let the browser pan a zoomed document without reflowing its contents.
    if (vv && Math.abs(vv.scale - 1) > 0.01) return
    const box = probe.getBoundingClientRect()
    const layout = box.height || window.innerHeight
    const visible = vv?.height || layout
    const currentWidth = box.width || window.innerWidth
    const field = document.activeElement
    const editing = field instanceof HTMLElement && field.matches('input,textarea,[contenteditable=true]')
    if (Math.abs(width - currentWidth) > 2) baseline = layout
    width = currentWidth
    const standalone = (navigator as Navigator & { standalone?: boolean }).standalone ||
      window.matchMedia?.('(display-mode: standalone)').matches
    const delta = Math.max(layout, baseline) - visible
    const keyboard = editing && delta >= 90
    const height = standalone && !keyboard ? layout : visible
    if (!editing) baseline = height
    else baseline = Math.max(baseline, height)

    const next: Record<string, string> = {
      'app-height': height + 'px',
      'app-width': width + 'px',
      'app-offset': (vv?.offsetTop || 0) + 'px',
      'keyboard-height': (keyboard ? delta : 0) + 'px',
    }
    // 視窗捲動事件很密：值沒變就什麼都不寫，否則每次都會讓整頁（含毛玻璃、桌布濾鏡）重算樣式。
    const changed = Object.keys(next).filter(key => written[key] !== next[key])
    if (changed.length || keyboard !== root.hasAttribute('data-keyboard')) {
      const log = document.querySelector<HTMLElement>('[role=log], [data-screen=sms-thread] main')
      const pinned = log && log.scrollHeight - log.scrollTop - log.clientHeight < 4
      for (const key of changed) {
        root.style.setProperty('--' + key, next[key])
        written[key] = next[key]
      }
      root.toggleAttribute('data-keyboard', keyboard)
      if (pinned) log.scrollTop = log.scrollHeight
    }
    if (editing) {
      const rect = field.getBoundingClientRect()
      const top = vv?.offsetTop || 0
      if (rect.bottom > top + height || rect.top < top) field.scrollIntoView({ block: 'nearest' })
    }
  }
}
