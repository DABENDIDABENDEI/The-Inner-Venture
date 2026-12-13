// 鎖屏密碼輸入：只收數字，最多四位。
export const CODE_LENGTH = 4

export function pressKey(code: string, key: string): string {
  if (key === 'del') return code.slice(0, -1)
  if (!/^\d$/.test(key) || code.length >= CODE_LENGTH) return code
  return code + key
}

export const isComplete = (code: string): boolean => code.length === CODE_LENGTH
