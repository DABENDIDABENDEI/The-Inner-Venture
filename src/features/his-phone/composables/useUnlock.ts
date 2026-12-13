// 他的手機解鎖狀態：只記在這次打開 baby機 的期間，重新整理就又鎖上。
import { ref } from 'vue'
import { loadRepo } from '@/core/feature'
import type { HisPhoneRepo } from '../data/repo'
import { isComplete, pressKey } from '../logic/passcode'

const unlocked = ref(false)

export function useUnlock() {
  const code = ref('')
  const wrong = ref(false)

  async function press(key: string): Promise<void> {
    wrong.value = false
    code.value = pressKey(code.value, key)
    if (!isComplete(code.value)) return
    const ok = await (await loadRepo<HisPhoneRepo>('his-phone')).unlock(code.value)
    if (ok) unlocked.value = true
    else wrong.value = true
    code.value = ''
  }
  const lock = (): void => { unlocked.value = false }
  return { unlocked, code, wrong, press, lock }
}
