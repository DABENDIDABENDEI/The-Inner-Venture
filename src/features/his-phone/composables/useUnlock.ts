// 這支手機解鎖了沒、密碼按到哪裡。
import { computed, ref } from 'vue'
import { isComplete, pressKey } from '../logic/passcode'
import { phoneRepo } from '../logic/refresh'
import { lockPhone, openedPhone } from '../logic/session'

/** 連錯這麼多次，就可以直接看密碼。 */
export const TRIES = 3

/** opened：真的打開的那一刻（從裡面的 App 回到桌面不算）。solved：是輸入密碼打開的。 */
export function useUnlock(owner: string, opened: (solved: boolean) => void) {
  const code = ref('')
  const misses = ref(0)
  /** 剛打錯，還沒重新按。 */
  const wrong = ref(false)
  const unlocked = computed(() => !!owner && openedPhone.value === owner)
  function open(solved = false): void {
    openedPhone.value = owner
    misses.value = 0
    opened(solved)
  }
  async function press(key: string): Promise<void> {
    if (isComplete(code.value)) return
    wrong.value = false
    code.value = pressKey(code.value, key)
    if (!isComplete(code.value)) return
    if (await (await phoneRepo()).unlock(owner, code.value)) open(true)
    else {
      wrong.value = true
      misses.value++
    }
    code.value = ''
  }
  function lock(): void {
    lockPhone()
    code.value = ''
    wrong.value = false
    misses.value = 0
  }
  return { unlocked, code, wrong, misses, press, open, lock }
}
