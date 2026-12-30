// 手上拿的是誰的手機、解鎖了沒。只記在這次打開 baby機 的期間，重新整理就又鎖上；換一支拿，前一支就鎖回去。
import { computed, ref, watch, type Ref } from 'vue'
import { phoneRepo } from '../logic/refresh'
import { isComplete, pressKey } from '../logic/passcode'

/** 解鎖中的那支手機是哪位角色的；空的＝都鎖著。 */
export const openedPhone = ref('')
/** 連錯這麼多次，就可以直接看密碼。 */
export const TRIES = 3

/** opened：真的打開的那一刻（從裡面的 App 回到桌面不算）。 */
export function useUnlock(owner: Ref<string | undefined>, opened: (id: string) => void) {
  const code = ref('')
  const misses = ref(0)
  /** 剛打錯，還沒重新按。 */
  const wrong = ref(false)
  const unlocked = computed(() => !!owner.value && openedPhone.value === owner.value)
  function open(): void {
    openedPhone.value = owner.value ?? ''
    misses.value = 0
    if (owner.value) opened(owner.value)
  }
  async function press(key: string): Promise<void> {
    wrong.value = false
    code.value = pressKey(code.value, key)
    if (!isComplete(code.value) || !owner.value) return
    const ok = await (await phoneRepo()).unlock(owner.value, code.value)
    if (ok) open()
    else {
      wrong.value = true
      misses.value++
    }
    code.value = ''
  }
  function lock(): void {
    openedPhone.value = ''
    code.value = ''
    wrong.value = false
    misses.value = 0
  }
  // 換一支拿，剛才那支就鎖回去（剛進來時不算換）。
  watch(owner, (_, before) => { if (before) lock() })
  return { unlocked, code, wrong, misses, press, open, lock }
}
