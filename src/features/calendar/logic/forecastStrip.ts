// 主畫面小組件：經期預測顯示成一條粉色膠囊，算出每一天在膠囊的哪個位置。
export type StripPos = 'start' | 'mid' | 'end' | 'single' | null

export function stripPosition(day: number, range?: { start: number; end: number }): StripPos {
  if (!range || day < range.start || day > range.end) return null
  if (range.start === range.end) return 'single'
  if (day === range.start) return 'start'
  return day === range.end ? 'end' : 'mid'
}
