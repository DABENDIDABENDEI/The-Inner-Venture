// 在背景時有新的未讀或來電，用系統通知提醒。看得到畫面時不發，App 內已經有提示了。
import { watch } from 'vue'
import { featureRoute } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { notify } from '@/core/notify'
import { callCard } from '@/ui'
import { router } from '../router'
import { lockOptions, passcode } from './useLock'
import { unread, type Unread } from './useInbox'

const t = (key: string): string => i18n.global.t(key)
const stamp = (x: Unread): string => `${x.at}/${x.count ?? 1}`

/** 有鎖屏密碼又設定不顯示內容時，系統通知也不寫內容。 */
function words({ name, text }: Unread): { title: string; body: string } {
  const show = passcode.value ? lockOptions.value.show : 'all'
  return show === 'all' ? { title: name, body: text } : { title: show === 'name' ? name : t('shell.appName'), body: t('shell.lock.newMessage') }
}
export function watchSystemNotify(): void {
  let known: Map<string, string> | undefined
  watch(unread, (list) => {
    const fresh = known ? list.filter((x) => known!.get(x.key) !== stamp(x)) : []
    known = new Map(list.map((x) => [x.key, stamp(x)]))
    if (!document.hidden) return
    for (const x of fresh.slice(0, 3)) notify({ ...words(x), tag: x.key, path: router.resolve(featureRoute(x.link.feature, x.link.screen, x.link.query)).href })
  })
  watch(() => callCard.value?.ringing && callCard.value, (card) => {
    if (card && document.hidden) notify({ title: card.name, body: card.by ? i18n.global.t('common.call.groupInvite', { name: card.by }) : t('common.call.invite'), tag: 'call' })
  })
}
