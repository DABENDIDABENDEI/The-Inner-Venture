// 手機內容的更新：打開手機時太久沒更新就自己來，也可以手動。放在畫面外面，離開也會做完。
import { reactive } from 'vue'
import { AiError, aiReady, type AiErrorKind } from '@/core/ai'
import { loadRepo } from '@/core/feature'
import type { HisPhoneRepo } from '../data/repo'
import type { PhoneRow } from '../types'
import { writeNews } from './write'

const HOUR = 3_600_000
/** 可以選的間隔（小時）。0 是關閉。 */
export const EVERY = [0, 8, 24] as const
const USUAL = 24
/** 沒成功時，隔這麼久才會再自己試。 */
const RETRY = 10 * 60_000

export const phoneRepo = (): Promise<HisPhoneRepo> => loadRepo<HisPhoneRepo>('his-phone')
export const everyOf = (row: Pick<PhoneRow, 'every'>): number => row.every ?? USUAL
export const isDue = (row: Pick<PhoneRow, 'every' | 'madeAt'>, now: number): boolean => everyOf(row) > 0 && now - (row.madeAt ?? 0) >= everyOf(row) * HOUR

/** 正在更新的、上次沒成功的原因，都按角色記。 */
export const busy = reactive<Record<string, boolean>>({})
export const failures = reactive<Record<string, AiErrorKind>>({})
const tried = new Map<string, number>()

export async function refreshPhone(id: string, now = Date.now()): Promise<void> {
  if (busy[id] || !aiReady.value) return
  busy[id] = true
  tried.set(id, now)
  delete failures[id]
  try {
    const repo = await phoneRepo()
    await repo.fill(id, await writeNews(id, await repo.contents(id), now), now)
  } catch (err) {
    failures[id] = err instanceof AiError ? err.kind : 'empty'
    console.warn('[his-phone] refresh failed', err)
  } finally { delete busy[id] }
}
/** 打開他的手機時呼叫。 */
export async function refreshIfDue(id: string, now = Date.now()): Promise<void> {
  if (now - (tried.get(id) ?? 0) < RETRY) return
  if (isDue(await (await phoneRepo()).contents(id), now)) await refreshPhone(id, now)
}
