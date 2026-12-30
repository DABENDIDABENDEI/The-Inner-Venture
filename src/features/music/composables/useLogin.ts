// 登入網易雲：掃碼（每兩秒多問一次掃了沒）、簡訊驗證碼（見 usePhoneLogin.ts），或貼上 Cookie。
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { platform } from '@/core/platform'
import { showToast } from '@/ui'
import { checkQr, signIn, startQr, type QrState } from '../data/account'
import { drawQr } from '../data/qrImage'
import { login } from '../data/settings'
import { MusicError } from '../types'

const EVERY = 2500
/** 偶爾一次連不上不算失敗；連續這麼多次才停下來。 */
const TOLERATE = 4
type State = QrState | 'making' | 'failed'

function useQr(welcome: () => void, fail: (err: unknown) => void) {
  const state = ref<State>('making')
  const image = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  let turn = 0
  function halt(): void {
    turn += 1
    clearTimeout(timer)
  }
  function stop(err: unknown): void {
    state.value = 'failed'
    fail(err)
  }
  async function ask(key: string, mine: number, missed: number): Promise<void> {
    try {
      const next = document.hidden ? state.value : await checkQr(key)
      if (mine !== turn) return
      if (next === 'done') {
        halt()
        return welcome()
      }
      state.value = next
      if (next !== 'expired') poll(key, mine)
    } catch (err) {
      if (mine !== turn) return
      const soft = err instanceof MusicError && (err.code === 'offline' || err.code === 'server')
      if (soft && missed < TOLERATE) poll(key, mine, missed + 1)
      else stop(err)
    }
  }
  function poll(key: string, mine: number, missed = 0): void { timer = setTimeout(() => void ask(key, mine, missed), EVERY) }
  async function make(): Promise<void> {
    halt()
    const mine = turn
    state.value = 'making'
    image.value = ''
    try {
      const { key, url } = await startQr()
      const drawn = await drawQr(url)
      if (mine !== turn) return
      image.value = drawn
      state.value = 'waiting'
      poll(key, mine)
    } catch (err) { if (mine === turn) stop(err) }
  }
  onBeforeUnmount(halt)
  return { state, image, make, halt }
}

/** 手機用分享選單才能存到相簿；電腦直接下載。 */
async function savePicture(url: string): Promise<void> {
  const file = new File([await (await fetch(url)).blob()], 'netease-login.png', { type: 'image/png' })
  if (!platform.hasHover && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => undefined)
  else platform.saveFile(file.name, file)
}

/** active：抽屜開著而且停在掃碼那一頁。 */
export function useLogin(active: Ref<boolean>, finish: () => void) {
  const { t } = useI18n()
  const error = ref('')
  const busy = ref(false)
  const fail = (err: unknown): void => { error.value = t(`music.error.${err instanceof MusicError ? err.code : 'data'}`) }
  function welcome(): void {
    showToast(t('music.login.done', { name: login.value?.name }))
    finish()
  }
  const qr = useQr(welcome, fail)
  function again(): void {
    error.value = ''
    void qr.make()
  }
  /** done：成功就是登入好了。 */
  async function run(what: () => Promise<void>, done = false): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    error.value = ''
    try {
      await what()
      if (done) welcome()
      return true
    } catch (err) {
      fail(err)
      return false
    } finally { busy.value = false }
  }
  watch(active, (on) => {
    error.value = ''
    if (on) again()
    else qr.halt()
  }, { immediate: true })
  return { state: qr.state, image: qr.image, error, busy, again, run, paste: (cookie: string) => run(() => signIn(cookie, 'cookie'), true), saveQr: () => savePicture(qr.image.value) }
}
