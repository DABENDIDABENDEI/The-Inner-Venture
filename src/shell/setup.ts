// 外殼啟動：載入語言、主題、功能註冊表。
import './packs/plain.css'
import './packs/cookie.css'
import './packs/blob.css'
import './packs/ink.css'
import './packs/plush.css'
import './packs/dream.css'
import './packs/dainty.css'
import './packs/crayon.css'
import './packs/wash.css'
import './packs/cottage.css'
import './packs/tile.css'
import './packs/see.css'
import './packs/app.css'
import { currentLocale, loadLocale, offerMessages, registerMessages, restoreLocale } from '@/core/i18n'
import { restoreTheme } from '@/core/theme'
import { installFeatures, startBackground } from '@/core/feature'
import { platform } from '@/core/platform'
import { FEATURES } from '@/features/registry'
import { watchInbox } from './composables/useInbox'
import { watchSystemNotify } from './composables/useSystemNotify'
import { startAutoBackup } from './backup/auto/schedule'
import { tidyUndo } from './backup/useBackup'
import { upgradeWide } from './layout/layoutStore'
import { mountUserCss } from './customize/userCss'
import { picks } from './customize/store'
import { loadMyPacks, mountMyPacks } from './packs/mine'
import { openShelf } from './packs/shelf'
import zhCN from './locales/zh-CN.json'

const IDLE = 5000

export async function setupShell(): Promise<void> {
  registerMessages('zh-CN', zhCN)
  offerMessages('zh-TW', () => import('./locales/zh-TW.json'))
  offerMessages('en', () => import('./locales/en.json'))
  restoreLocale()
  restoreTheme()
  mountMyPacks()
  openShelf()
  mountUserCss()
  const { home, chat, apps } = picks
  await Promise.all([installFeatures(FEATURES), loadMyPacks([home, chat, apps]).catch((err) => console.warn('[packs] load failed', err))])
  upgradeWide()
  startBackground()
  watchInbox()
  watchSystemNotify()
  void platform.requestPersistentStorage()
  void tidyUndo().catch((err) => console.warn('[backup] tidy failed', err))
  startAutoBackup()
  // 中文介面的幫助和猜詞簡繁都認得，打開之後再慢慢下載另一種；目前的語言剛剛沒下載到的也在這時再試。
  setTimeout(() => void loadLocale(currentLocale() === 'en' ? 'en' : 'zh-TW').catch((err) => console.warn('[i18n] load failed', err)), IDLE)
}
