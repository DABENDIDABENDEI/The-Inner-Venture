// 量出分頁、右上角的圓和面板的位置，算成一條外框線。大小變了重算；換分頁時滑過去。
import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { between, folderPath, type Flap, type Folder } from '../logic/folderPath'
import { calm } from '../logic/motion'

const SLIDE = 260

interface Parts { root: Ref<HTMLElement | undefined>; inside: Ref<HTMLElement | undefined>; corner: Ref<HTMLElement | undefined> }

/** 現在各塊在哪裡；還沒畫出來時沒有。 */
function measure(el?: HTMLElement, panel?: HTMLElement, corner?: HTMLElement): Folder | undefined {
  if (!el || !panel?.offsetWidth) return
  const base = el.getBoundingClientRect()
  // 抽屜和畫面進場時會縮放，用沒縮放的大小算。
  const scale = base.width / el.offsetWidth || 1
  const boxOf = (x: Element) => { const r = x.getBoundingClientRect(); return { x: (r.left - base.left) / scale, y: (r.top - base.top) / scale, w: r.width / scale, h: r.height / scale } }
  const edge = 0.5
  const box = boxOf(panel)
  const tab = el.querySelector(':scope > .tabs [data-state=on]')
  const flap = tab && boxOf(tab)
  const knob = corner && boxOf(corner)
  const top = box.y + edge
  return {
    box: { x: box.x + edge, y: top, w: box.w - edge * 2, h: box.h - edge * 2 },
    // 寬螢幕的分頁排在左邊，就只是一塊面板。
    flap: flap && flap.y + flap.h <= box.y + 4 && flap.x >= box.x - 1 ? { x: Math.max(flap.x, box.x) + edge, w: Math.min(flap.w, box.w) - edge * 2, y: flap.y + edge } : undefined,
    knob: knob && knob.y < box.y && knob.y + knob.h > box.y ? { x: knob.x + knob.w / 2, y: knob.y + knob.h / 2, r: knob.w / 2 - edge } : undefined,
    round: Math.min(28, Math.max(12, parseFloat(getComputedStyle(panel).getPropertyValue('--folder-round')) || 26)),
  }
}

export function useFolderShape({ root, inside, corner }: Parts, at: () => unknown) {
  const path = ref('')
  /** 左上、右上角是不是方的（分頁或圓貼著那一邊），裡面的內容要跟著。 */
  const square = ref({ start: false, end: false })
  let shown: Flap | undefined
  let frame = 0

  const now = (): Folder | undefined => measure(root.value, inside.value, corner.value)
  function draw(found: Folder, flap = found.flap): void {
    shown = flap
    path.value = folderPath({ ...found, flap })
  }
  function settle(): void {
    cancelAnimationFrame(frame)
    const found = now()
    if (!found) return
    const { flap, box, knob } = found
    square.value = { start: !!flap && flap.x - box.x < 2, end: !!knob || (!!flap && box.x + box.w - flap.x - flap.w < 2) }
    draw(found)
  }
  function slide(): void {
    const from = shown
    settle()
    const found = now()
    if (!from || !found?.flap || calm()) return
    const [to, began] = [found.flap, performance.now()]
    const step = (time: number): void => {
      const part = Math.min(1, Math.max(0, (time - began) / SLIDE))
      draw(found, between(from, to, 1 - (1 - part) ** 3))
      if (part < 1) frame = requestAnimationFrame(step)
    }
    draw(found, from)
    frame = requestAnimationFrame(step)
  }

  watch(at, slide, { flush: 'post' })
  let watcher: ResizeObserver | undefined
  onMounted(() => {
    settle()
    if (typeof ResizeObserver === 'undefined') return
    watcher = new ResizeObserver(settle)
    for (const el of [root.value, inside.value, corner.value, ...root.value?.querySelectorAll(':scope > .tabs [data-state]') ?? []]) if (el) watcher.observe(el)
  })
  onBeforeUnmount(() => { watcher?.disconnect(); cancelAnimationFrame(frame) })
  return { path, square }
}
