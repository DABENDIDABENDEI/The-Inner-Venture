// 鎖屏：打開 baby機 時先顯示，上滑解鎖。離開超過 5 分鐘再回來會重新鎖上。可以在設定裡關掉。
import { ref } from 'vue'
import { readSetting, writeSetting } from '@/core/storage'

const RELOCK_AFTER_MS = 5 * 60_000

export const lockEnabled = ref<boolean>(readSetting('lock.enabled', true))
export const locked = ref<boolean>(lockEnabled.value)

export function setLockEnabled(on: boolean): void {
  lockEnabled.value = on
  writeSetting('lock.enabled', on)
}

export function unlock(): void {
  locked.value = false
}

let hiddenAt = 0
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now()
    else if (lockEnabled.value && hiddenAt && Date.now() - hiddenAt > RELOCK_AFTER_MS) locked.value = true
  })
}
