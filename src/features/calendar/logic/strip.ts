// 主畫面小組件：經期（含預測）連成一條粉色膠囊，算出每一天在膠囊的哪個位置。
import type { Phase } from '../types'

export type StripPos = 'start' | 'mid' | 'end' | 'single' | null
const pink = (phase?: Phase): boolean => phase === 'period' || phase === 'predict'

/** 每個月自己算：跨月的經期在月底和月初各自收尾。 */
export function stripPositions(phases: Phase[]): StripPos[] {
  return phases.map((p, i) => {
    if (!pink(p)) return null
    const [before, after] = [pink(phases[i - 1]), pink(phases[i + 1])]
    if (before && after) return 'mid'
    if (!before && !after) return 'single'
    return before ? 'end' : 'start'
  })
}
