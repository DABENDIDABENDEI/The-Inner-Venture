// 程式控制的小動畫。全部只動位移、大小和透明度；系統開了「減少動態效果」就不播。
/** 不要播動畫：使用者在系統裡關掉了，或是瀏覽器不支援。 */
export const calm = (): boolean => typeof Element.prototype.animate !== 'function' || !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches

/** 播完（或中途被停掉）才往下走。 */
export async function play(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions): Promise<void> {
  if (calm()) return
  await el.animate(frames, options).finished.catch(() => undefined)
}

const COLORS = ['--accent', '--stick-gold', '--stick-sky']
const STAR = 'polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%)'
/** 從某個東西的中間濺開一圈小點。reach 是飛多遠。 */
export function burst(from: Element, { count = 9, reach = 30, size = 6 } = {}): void {
  const room = from.closest<HTMLElement>('[data-screen]')
  if (calm() || !room) return
  const [at, base] = [from.getBoundingClientRect(), room.getBoundingClientRect()]
  const layer = document.createElement('span')
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, { position: 'absolute', zIndex: '6', left: `${at.left + at.width / 2 - base.left}px`, top: `${at.top + at.height / 2 - base.top}px`, pointerEvents: 'none' })
  const dots = Array.from({ length: count }, (_, i) => {
    const dot = document.createElement('i')
    const [turn, far, wide] = [(360 / count) * i + (i % 3) * 9, reach * (0.72 + (i % 4) * 0.14), size * (i % 2 ? 1.5 : 1)]
    Object.assign(dot.style, { position: 'absolute', width: `${wide}px`, height: `${wide}px`, margin: `${-wide / 2}px`, background: `var(${COLORS[i % COLORS.length]})`, clipPath: i % 2 ? STAR : 'circle()' })
    layer.append(dot)
    const go = (x: number, scale: number): string => `rotate(${turn}deg) translateX(${x}px) scale(${scale})`
    return dot.animate([{ transform: go(reach * 0.25, 0.3), opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: go(far, 1), opacity: 1, offset: 0.65 }, { transform: go(far * 1.08, 0.3), opacity: 0 }], { duration: 560 + (i % 3) * 90, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)', fill: 'both' }).finished
  })
  room.append(layer)
  void Promise.allSettled(dots).then(() => layer.remove())
}
