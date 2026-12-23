/** 寬度夠放側邊欄加組件區、高度也不是橫放手機時，才用寬畫面的主畫面。 */
export function surfaceFor(width: number, height: number): 'phone' | 'wide' {
  return width >= 760 && height >= 481 ? 'wide' : 'phone'
}
