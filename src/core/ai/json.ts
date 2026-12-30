// 從回覆裡拿出 JSON。模型常在前後多寫字，或寫到一半被截斷；能用的都留下來。
export type LooseRow = Record<string, unknown>

/** 不是文字的當成空的；空白和換行併成一個空格，太長就截斷。 */
export const cleanText = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
/** 不是清單的當成空的，裡面不是物件的跳過。 */
export const looseRows = (v: unknown): LooseRow[] => (Array.isArray(v) ? v.filter((x): x is LooseRow => !!x && typeof x === 'object') : [])

function attempt(text: string): LooseRow | undefined {
  try {
    const data: unknown = JSON.parse(text)
    return data && typeof data === 'object' && !Array.isArray(data) ? data as LooseRow : undefined
  } catch { return undefined }
}

/** 找出回覆裡的 JSON。寫到一半斷掉時，退回最後一個完整的物件再把括號補上。 */
export function looseJson(raw: string): LooseRow {
  const text = raw.slice(Math.max(0, raw.indexOf('{')))
  const whole = attempt(text.slice(0, text.lastIndexOf('}') + 1))
  if (whole) return whole
  for (let end = text.lastIndexOf('}'); end > 0; end = text.lastIndexOf('}', end - 1)) {
    for (const tail of [']}', ']}]}']) {
      const data = attempt(text.slice(0, end + 1) + tail)
      if (data) return data
    }
  }
  return {}
}
