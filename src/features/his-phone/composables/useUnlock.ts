// 手上拿的是誰的手機、解鎖了沒。只記在這次打開 baby機 的期間，重新整理就又鎖上；換一支拿，前一支就鎖回去。
import { computed, ref, watch, type Ref } from 'vue'
import { loadRepo } from '@/core/feature'
import type { HisPhoneRepo } from '../data/repo'
import { isComplete, pressKey } from '../logic/passcode'

/** 解鎖中的那支手機是哪位角色的；空的＝都鎖著。 */
export const openedPhone = ref('')

export function useUnlock(owner: Ref<string | undefined>) {
  const code = ref('')
  const wrong = ref(false)
  const unlocked = computed(() => !!owner.value && openedPhone.value === owner.value)
  const open = (): void => { openedPhone.value = owner.value ?? '' }

  async function press(key: string): Promise<void> {
    wrong.value = false
    code.value = pressKey(code.value, key)
    if (!isComplete(code.value) || !owner.value) return
    const ok = await (await loadRepo<HisPhoneRepo>('his-phone')).unlock(owner.value, code.value)
    if (ok) open()
    else wrong.value = true
    code.value = ''
  }
  function lock(): void {
    openedPhone.value = ''
    code.value = ''
    wrong.value = false
  }
  // 換一支拿，剛才那支就鎖回去（剛進來時不算換）。
  watch(owner, (_, before) => { if (before) lock() })
  return { unlocked, code, wrong, press, open, lock }
}
