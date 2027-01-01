// 拖動換位時，其他格子從舊位置滑到新位置，而不是瞬間跳過去。
import { nextTick } from 'vue'

/** 滑完前不判斷手指下是哪一格，免得在滑動中的格子上連續換位。 */
const SLIDE_MS = 200
export const SETTLE_MS = 220

/** change 改排版；page 是要看著滑動的那一頁，zoom 是主畫面的縮放。 */
export function slide(page: Element | null, zoom: number, change: () => void): void {
  const before = new Map<string, DOMRect>()
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (page && !reduce) for (const el of page.querySelectorAll<HTMLElement>('[data-home-key]')) before.set(el.dataset.homeKey ?? '', el.getBoundingClientRect())
  change()
  if (!before.size) return
  void nextTick(() => {
    for (const el of page?.querySelectorAll<HTMLElement>('[data-home-key]') ?? []) {
      const old = before.get(el.dataset.homeKey ?? '')
      if (!old) continue
      const now = el.getBoundingClientRect()
      const dx = (old.left - now.left) / zoom
      const dy = (old.top - now.top) / zoom
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: SLIDE_MS, easing: 'ease-out' })
    }
  })
}
