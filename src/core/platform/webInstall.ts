// 加到主畫面。Android 和電腦的瀏覽器準備好時會給一個事件，按下時才能叫出系統的安裝視窗；iPhone 沒有，要照步驟自己加。
import type { InstallWay, Platform } from './types'

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let ready: InstallEvent | undefined
let done = false
const waiting = new Set<() => void>()
const tell = (): void => waiting.forEach((run) => run())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    // 不讓瀏覽器自己跳出提示，等使用者從設置裡按。
    e.preventDefault()
    ready = e as InstallEvent
    tell()
  })
  window.addEventListener('appinstalled', () => { ready = undefined; done = true; tell() })
}

/** 從主畫面打開的。 */
const standalone = (): boolean => (navigator as Navigator & { standalone?: boolean }).standalone === true || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches)

export function wayOf(ua: string, touch = 0): Exclude<InstallWay, 'done' | 'ask'> {
  if (/MicroMessenger|\bLine\/|FBAN|FBAV|Instagram|\bQQ\/|Weibo|Threads|BytedanceWebview|XiaoHongShu|discover\//i.test(ua)) return 'app'
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? 'ios' : 'menu'
}

export const webInstall: Pick<Platform, 'installWay' | 'onInstallChange' | 'install'> = {
  installWay: () => (done || standalone() ? 'done' : ready ? 'ask' : wayOf(navigator.userAgent, navigator.maxTouchPoints)),
  onInstallChange(run) {
    waiting.add(run)
    return () => { waiting.delete(run) }
  },
  async install() {
    if (!ready) return false
    const event = ready
    // 這個事件只能用一次，取消了要等瀏覽器再給。
    ready = undefined
    await event.prompt()
    const { outcome } = await event.userChoice
    tell()
    return outcome === 'accepted'
  },
}
