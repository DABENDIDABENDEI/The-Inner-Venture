// 還沒看的事：每個功能自己說有哪些（manifest 的 inbox），這裡收在一起，給桌面圖示的數字、鎖屏和系統通知用。
import { computed, shallowRef } from 'vue'
import { on, type AppEvents } from '@/core/events'
import { installed, isUsable, type InboxItem } from '@/core/feature'
import { readSetting, writeSetting } from '@/core/storage'

export interface Unread extends InboxItem { key: string; feature: string; icon: string }
/** 新的在前。 */
export const unread = shallowRef<Unread[]>([])
const EVERY = 30_000
const SOON = 250
let wait: ReturnType<typeof setTimeout> | undefined

export async function readInbox(): Promise<void> {
  const lists = await Promise.all(installed.value.filter((f) => f.inbox && isUsable(f.id)).map(async (f) => {
    const found = await f.inbox!().catch((err: unknown) => { console.warn('[inbox] failed', f.id, err); return [] })
    return found.map((x) => ({ ...x, key: `${f.id}/${x.id}`, feature: f.id, icon: f.icon }))
  }))
  unread.value = lists.flat().sort((a, b) => b.at - a.at)
}
/** 一次來很多變動時只讀一次。 */
export function lookSoon(): void {
  clearTimeout(wait)
  wait = setTimeout(() => { void readInbox() }, SOON)
}
/** 啟動時呼叫一次。功能有變動時會發自己的 xxx:changed（寫在 manifest 的 emits）。 */
export function watchInbox(): void {
  const names = installed.value.filter((f) => f.inbox).flatMap((f) => (f.emits ?? []).filter((x) => x.endsWith(':changed')))
  for (const name of names) on(name as keyof AppEvents, lookSoon)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lookSoon() })
  setInterval(lookSoon, EVERY)
  lookSoon()
}

const KEY = 'notify.badges'
const shown = shallowRef<boolean>(readSetting(KEY, true))
export const badges = computed({ get: () => shown.value, set: (on: boolean) => { shown.value = on; writeSetting(KEY, on) } })
/** 桌面項目（app:chat）上的數字，沒有就是空的。 */
export function badgeOf(key: string): string {
  const id = key.startsWith('app:') ? key.slice(4) : ''
  if (!id || !shown.value) return ''
  const n = unread.value.reduce((sum, x) => sum + (x.feature === id ? x.count ?? 1 : 0), 0)
  return n > 99 ? '99+' : n ? String(n) : ''
}
