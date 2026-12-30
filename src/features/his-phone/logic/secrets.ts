// 手機裡要自己找的東西：密碼的意思、沒送出的草稿、收回的訊息、刪掉的照片。純函式。
import type { PhoneRow } from '../types'

/** 這支手機現在有哪些。id 對應到畫面上的那一個。 */
export function secretsOf(p: PhoneRow): string[] {
  return [
    ...(p.lock?.open ? ['lock'] : []),
    ...(p.draft ? ['draft'] : []),
    ...p.chats.filter((c) => c.lines.some((l) => l.gone)).map((c) => `chat:${c.id}`),
    ...p.shots.filter((s) => s.gone && s.secret).map((s) => `shot:${s.id}`),
  ]
}
export function secretCount(p: PhoneRow): { found: number; all: number } {
  const all = secretsOf(p)
  return { found: all.filter((x) => p.secrets?.includes(x)).length, all: all.length }
}
