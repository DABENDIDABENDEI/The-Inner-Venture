// 計劃頁的動畫：打勾後那一行浮起來飛到另一個資料夾，其他行和資料夾順著補位；新增的浮上來。
// 做法是記下改之前各行在哪裡，改完再從舊的位置滑到新的。沒有要播動畫時就直接改。
import { nextTick, type Ref } from 'vue'
import { platform } from '@/core/platform'
import { burst, calm, play } from '@/ui'

/** 換成新的內容。tick 是剛打勾或取消的那一件，done 是變成完成。 */
export type Show = (update: () => unknown, tick?: { id: string; done: boolean }) => Promise<void>
type Spots = Map<string, DOMRect>
const SLIDE: KeyframeAnimationOptions = { id: 'slide', duration: 380, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' }
const FLY = 480

const listsIn = (root: HTMLElement): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('[data-list]')]
const rowsIn = (root: HTMLElement): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('[data-list] > [data-task]')]
/** 上一次還沒滑完的先停下來，才量得到真正的位置。 */
const stop = (els: HTMLElement[]): void => { for (const el of els) for (const a of el.getAnimations()) if (a.id === 'slide') a.cancel() }
const measure = (root: HTMLElement): Spots => new Map([...listsIn(root), ...rowsIn(root)].map((el) => [el.dataset.list ?? el.dataset.task!, el.getBoundingClientRect()]))

/** 打勾的那一下：圓圈彈起來、濺開小點。 */
async function pop(row: HTMLElement, done: boolean): Promise<void> {
  const dot = row.querySelector('[role=checkbox] i')
  if (!dot) return
  row.dataset.ticking = String(done)
  if (done) { burst(dot); platform.vibrate(12) }
  await play(dot, [{ scale: 1 }, { scale: 0.7, offset: 0.25 }, { scale: 1.3, offset: 0.6 }, { scale: 1 }], { duration: 300, easing: 'ease-out' })
}
/** 照原本的樣子複製一份，拿來飛；真的那一行已經在新的地方了。 */
function ghostOf(row: HTMLElement): HTMLElement {
  const ghost = row.cloneNode(true) as HTMLElement
  for (const name of ['data-task', 'data-part']) ghost.removeAttribute(name)
  for (const el of ghost.querySelectorAll('[data-act]')) el.removeAttribute('data-act')
  ghost.inert = true
  ghost.setAttribute('aria-hidden', 'true')
  ghost.classList.add('ghost')
  return ghost
}
async function fly(root: HTMLElement, ghost: HTMLElement, from: DOMRect, to?: HTMLElement): Promise<void> {
  const [base, end] = [root.getBoundingClientRect(), to?.getBoundingClientRect()]
  Object.assign(ghost.style, { left: `${from.left - base.left}px`, top: `${from.top - base.top}px`, width: `${from.width}px` })
  root.append(ghost)
  const [x, y] = [end ? end.left - from.left : 0, end ? end.top - from.top : 60]
  if (to) void play(to, [{ opacity: 0 }, { opacity: 0 }], { duration: FLY - 40 })
  await play(ghost, [
    { transform: 'none' }, { transform: `translate(${x * 0.1}px, ${y * 0.1 - 8}px) scale(1.03)`, offset: 0.28 }, { transform: `translate(${x}px, ${y}px)`, opacity: to ? 1 : 0 },
  ], { duration: FLY, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)' })
  ghost.remove()
}
/** 清單變高變矮，和沒有飛的那些行。 */
function settle(root: HTMLElement, before: Spots, flying?: string): void {
  const after = measure(root)
  for (const list of listsIn(root)) {
    const [old, now] = [before.get(list.dataset.list!), after.get(list.dataset.list!)!]
    if (old && Math.abs(old.height - now.height) > 1) void play(list, [{ flex: 'none', height: `${old.height}px` }, { flex: 'none', height: `${now.height}px` }], SLIDE)
    for (const row of rowsIn(root)) {
      const id = row.dataset.task!
      if (row.parentElement !== list || id === flying) continue
      const spot = before.get(id)
      if (!spot || !old) { void play(row, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], SLIDE); continue }
      const moved = (spot.top - old.top) - (after.get(id)!.top - now.top)
      if (Math.abs(moved) > 1) void play(row, [{ transform: `translateY(${moved}px)` }, { transform: 'none' }], SLIDE)
    }
  }
}

export function useFlight(root: Ref<HTMLElement | undefined>): Show {
  return async (update, tick) => {
    const box = root.value
    if (!box || calm()) { await update(); return }
    const row = tick && box.querySelector<HTMLElement>(`[data-list] > [data-task="${CSS.escape(tick.id)}"]`)
    if (row) await pop(row, tick.done)
    const before = measure(box)
    const ghost = row ? ghostOf(row) : undefined
    await update()
    await nextTick()
    stop([...listsIn(box), ...rowsIn(box)])
    const landed = tick && box.querySelector<HTMLElement>(`[data-list] > [data-task="${CSS.escape(tick.id)}"]`)
    // 沒存成功的還在原地，恢復原樣。
    if (row?.isConnected) delete row.dataset.ticking
    settle(box, before, ghost && tick?.id)
    if (ghost && tick) void fly(box, ghost, before.get(tick.id)!, landed ?? undefined)
  }
}
