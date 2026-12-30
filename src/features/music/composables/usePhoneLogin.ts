// 手機號＋簡訊驗證碼登入。不收密碼。
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { sendCode, signInByPhone } from '../data/account'

const WAIT = 60
/** run 會顯示錯誤，並在登入成功後關掉抽屜。 */
export function usePhoneLogin(run: (what: () => Promise<void>, done?: boolean) => Promise<boolean>) {
  const { t } = useI18n()
  const area = ref('86')
  const phone = ref('')
  const code = ref('')
  const left = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined
  onBeforeUnmount(() => clearInterval(timer))
  const digits = (text: string): string => text.replace(/\D/g, '')
  const ready = computed(() => digits(area.value).length > 0 && digits(phone.value).length >= 6)

  async function send(): Promise<void> {
    if (left.value || !ready.value) return
    if (!await run(() => sendCode(digits(phone.value), digits(area.value)))) return
    showToast(t('music.login.sent'))
    left.value = WAIT
    clearInterval(timer)
    timer = setInterval(() => {
      left.value -= 1
      if (left.value <= 0) clearInterval(timer)
    }, 1000)
  }
  const enter = (): Promise<boolean> => run(() => signInByPhone(digits(phone.value), digits(area.value), digits(code.value)), true)
  return { area, phone, code, left, ready, send, enter }
}
