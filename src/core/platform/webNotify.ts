// 網頁版的系統通知。Android 的瀏覽器一定要透過 service worker 才能發，所以先試那個，沒有再直接發。
import type { NotifyState, Platform } from './types'

const supported = (): boolean => typeof Notification !== 'undefined'
const state = (): NotifyState => (supported() ? Notification.permission : 'unsupported')
let worker: Promise<ServiceWorkerRegistration | undefined> | undefined
/** 點了通知就打開那一頁。 */
const open = (path?: string): void => { if (path) location.hash = path.replace(/^#/, '') }

function ready(): Promise<ServiceWorkerRegistration | undefined> {
  worker ??= (async () => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker.addEventListener('message', (e: MessageEvent<{ open?: string }>) => open(e.data?.open))
    await navigator.serviceWorker.register('./sw.js')
    return navigator.serviceWorker.ready
  })().catch((err: unknown) => { console.warn('[notify] no worker', err); return undefined })
  return worker
}

export const webNotify: Pick<Platform, 'notifyState' | 'askNotify' | 'notify'> = {
  notifyState: state,
  async askNotify() {
    if (!supported()) return 'unsupported'
    const answer = await Notification.requestPermission()
    if (answer === 'granted') void ready()
    return answer
  },
  async notify({ title, body, tag, path }) {
    const reg = await ready()
    if (reg) return reg.showNotification(title, { body, tag, data: { path } })
    const note = new Notification(title, { body, tag })
    note.onclick = () => { window.focus(); open(path); note.close() }
  },
}
