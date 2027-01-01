// 貼在畫面左右兩邊、可以拖動的小東西：拖到哪一邊、多高會記住；沒拖過就停在 home 那一列旁邊。點一下和拖動分得開。
import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'

interface Place { side: 'left' | 'right'; /** 由上往下 0 到 1。 */ y: number }
const KEY = 'games.talk'
/** 移動超過這麼多才算拖。 */
const SLOP = 6
const EDGE = 28

/** 一開始和每次大小變了都做一次。 */
function watchSize(el: Ref<HTMLElement | undefined>, run: () => void): void {
  let watcher: ResizeObserver | undefined
  onMounted(() => {
    run()
    if (typeof ResizeObserver === 'undefined' || !el.value) return
    watcher = new ResizeObserver(run)
    watcher.observe(el.value)
  })
  onBeforeUnmount(() => watcher?.disconnect())
}

export function useDock(layer: Ref<HTMLElement | undefined>, home: () => Element | null | undefined) {
  const saved = readSetting<Place | null>(KEY, null)
  const place = ref<Place>(saved ?? { side: 'right', y: 0.8 })
  let chosen = !!saved
  const moved = ref<{ dx: number; dy: number }>()
  let from: { x: number; y: number } | undefined
  let dragged = false

  function settle(): void {
    const [box, row] = [layer.value?.getBoundingClientRect(), home()?.getBoundingClientRect()]
    if (!chosen && box?.height && row?.height) place.value = { side: 'right', y: (row.top + row.height / 2 - box.top) / box.height }
  }
  watchSize(layer, settle)

  function down(e: PointerEvent): void {
    if (!e.isPrimary || e.button) return
    from = { x: e.clientX, y: e.clientY }
    dragged = false
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  function move(e: PointerEvent): void {
    if (!from) return
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y]
    if (!dragged && Math.hypot(dx, dy) < SLOP) return
    dragged = true
    moved.value = { dx, dy }
  }
  function up(e: PointerEvent): void {
    if (from && dragged && layer.value) {
      const box = layer.value.getBoundingClientRect()
      const y = Math.min(box.height - EDGE, Math.max(EDGE, e.clientY - box.top))
      place.value = { side: e.clientX < box.left + box.width / 2 ? 'left' : 'right', y: y / box.height }
      chosen = true
      writeSetting(KEY, place.value)
    }
    stop()
  }
  function stop(): void {
    from = undefined
    moved.value = undefined
  }
  /** 放在 click 上：剛拖完的那一下不算。 */
  const tapped = (run: () => void) => (): void => {
    if (!dragged) run()
    dragged = false
  }
  const style = computed(() => ({ '--y': place.value.y, '--dx': `${moved.value?.dx ?? 0}px`, '--dy': `${moved.value?.dy ?? 0}px` }))
  return { place, style, moving: computed(() => !!moved.value), tapped, grab: { onPointerdown: down, onPointermove: move, onPointerup: up, onPointercancel: stop } }
}
