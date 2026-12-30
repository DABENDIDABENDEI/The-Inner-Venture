// 鎖屏：打開 baby机 時先顯示，上滑解鎖；有密碼就再輸入密碼。離開一段時間再回來會重新鎖上。都在「鎖屏和通知」設定。
import { computed, ref, shallowRef } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'
import { isRight, makeCode, missed, RESET_WAIT, type SavedCode, type Tries } from '../lock/passcode'

export const RELOCK = { now: 0, one: 60_000, five: 5 * 60_000, half: 30 * 60_000 } as const
export type Relock = keyof typeof RELOCK
/** 鎖屏上的通知：顯示內容、只顯示是誰、不顯示。 */
export const NOTICES = ['all', 'name', 'none'] as const
export type NoticeShow = (typeof NOTICES)[number]
interface LockOptions { after: Relock; show: NoticeShow }

export const lockEnabled = ref<boolean>(readSetting('lock.enabled', true))
export const lockOptions = ref<LockOptions>({ after: 'five', show: 'all', ...readSetting<Partial<LockOptions>>('lock.options', {}) })
const saved = shallowRef<SavedCode | undefined>(readSetting<SavedCode | null>('lock.code', null) ?? undefined)
const NONE: Tries = { n: 0, until: 0 }
export const tries = ref<Tries>(readSetting('lock.tries', NONE))
/** 申請移除密碼的話，幾點可以移除。 */
export const resetAt = ref<number>(readSetting('lock.reset', 0))
export const passcode = computed(() => (lockEnabled.value ? saved.value : undefined))
export const locked = ref<boolean>(lockEnabled.value)

export function setLockEnabled(on: boolean): void {
  lockEnabled.value = on
  writeSetting('lock.enabled', on)
}
export function setLockOptions(next: Partial<LockOptions>): void {
  lockOptions.value = { ...lockOptions.value, ...next }
  writeSetting('lock.options', lockOptions.value)
}
export function unlock(): void {
  locked.value = false
}
/** 立刻鎖上，看看鎖屏的樣子。 */
export function lockNow(): void {
  if (lockEnabled.value) locked.value = true
}

function keepTries(next: Tries): void {
  tries.value = next
  writeSetting('lock.tries', next)
}
export function askReset(on: boolean): void {
  resetAt.value = on ? Date.now() + RESET_WAIT : 0
  writeSetting('lock.reset', resetAt.value)
}
/** 密碼對不對。輸錯會記下來；對了就把輸錯的次數和移除申請都取消。 */
export async function tryCode(code: string): Promise<boolean> {
  const ok = !!saved.value && await isRight(code, saved.value)
  if (!ok) { keepTries(missed(tries.value)); return false }
  keepTries(NONE)
  if (resetAt.value) askReset(false)
  return true
}
export async function setCode(code: string, hint?: string): Promise<void> {
  saved.value = await makeCode(code, hint)
  writeSetting('lock.code', saved.value)
  keepTries(NONE)
  askReset(false)
}
export function setHint(text: string): void {
  if (!saved.value) return
  saved.value = { ...saved.value, hint: text.trim().slice(0, 40) || undefined }
  writeSetting('lock.code', saved.value)
}
export function clearCode(): void {
  saved.value = undefined
  writeSetting('lock.code', null)
  keepTries(NONE)
  askReset(false)
}

let hiddenAt = 0
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    const after = RELOCK[lockOptions.value.after]
    if (document.hidden) { hiddenAt = Date.now(); if (!after) lockNow() }
    else if (hiddenAt && Date.now() - hiddenAt > after) lockNow()
  })
}
