// 打密碼：打滿就交給 check 看對不對，不對就晃一下清掉。guarded：要遵守連續輸錯的等待時間。
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { tries } from '../composables/useLock'
import { useNow } from '../composables/useNow'
import { pressKey } from './passcode'

const SHAKE = 260
export function useCodeEntry({ length, check, guarded = () => true }: { length: () => number; check: (code: string) => boolean | Promise<boolean>; guarded?: () => boolean }) {
  const { t } = useI18n()
  const now = useNow(1000)
  const code = ref('')
  const wrong = ref(false)
  let busy = false
  /** 還要等幾秒。 */
  const left = computed(() => (guarded() ? Math.max(0, Math.ceil((tries.value.until - now.value.getTime()) / 1000)) : 0))
  const waiting = computed(() => left.value && t('shell.lock.wait', { time: left.value > 60 ? t('shell.lock.minutes', { n: Math.ceil(left.value / 60) }) : t('shell.lock.seconds', { n: left.value }) }))
  watch(left, (n, before) => { if (!n && before) wrong.value = false })
  async function press(key: string): Promise<void> {
    if (busy || left.value) return
    wrong.value = false
    code.value = pressKey(code.value, key, length())
    if (code.value.length < length()) return
    busy = true
    wrong.value = !await check(code.value)
    // 錯了留一下再清掉，才看得到晃動。
    await new Promise((done) => setTimeout(done, wrong.value ? SHAKE : 0))
    code.value = ''
    busy = false
  }
  return { now, code, wrong, left, waiting, press }
}
