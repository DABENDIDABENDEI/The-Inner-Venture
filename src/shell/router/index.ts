import { createRouter, createWebHashHistory } from 'vue-router'
import { getFeature } from '@/core/feature'
import { trackPages } from '@/ui'
import FeatureScreenHost from '../screens/FeatureScreenHost.vue'
import { loadScreen } from './loadedScreens'

export const router = createRouter({
  // hash 模式：PWA 和原生 App 都不需要伺服器改寫網址；#safe 是安全模式，先保留。
  history: createWebHashHistory(),
  routes: [
    // 主畫面由 ShellRoot 一直留著，這裡不用再畫東西。
    { path: '/', name: 'home', component: { render: () => null } },
    { path: '/app/:feature/:screen?', name: 'feature', component: FeatureScreenHost },
    { path: '/settings', name: 'settings', component: () => import('../screens/SettingsScreen.vue') },
    { path: '/beautify', name: 'theme-studio', component: () => import('../screens/ThemeStudioScreen.vue') },
    { path: '/beautify/pack/:id', name: 'pack-edit', component: () => import('../screens/PackEditScreen.vue') },
    { path: '/settings/theme', redirect: '/beautify' },
    { path: '/settings/api', name: 'settings-api', component: () => import('../screens/ApiProfilesScreen.vue') },
    { path: '/settings/api/:id', name: 'settings-api-edit', component: () => import('../screens/ApiProfileEditScreen.vue') },
    { path: '/settings/voice', name: 'settings-voice', component: () => import('../screens/VoiceScreen.vue') },
    { path: '/settings/lock', name: 'settings-lock', component: () => import('../screens/LockScreenSettings.vue') },
    { path: '/settings/backup', name: 'settings-backup', component: () => import('../screens/BackupScreen.vue') },
    { path: '/settings/backup/github', name: 'settings-backup-github', component: () => import('../screens/GithubBackupScreen.vue') },
    { path: '/settings/storage', name: 'settings-storage', component: () => import('../screens/StorageScreen.vue') },
    { path: '/help', name: 'help', component: () => import('../screens/HelpScreen.vue') },
    { path: '/settings/features', redirect: '/app/store/home' },
    { path: '/dev/gallery', name: 'gallery', component: () => import('../screens/GalleryScreen.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

trackPages(router)

/** 點開 App 時先把畫面載好再換過去，才不會先露出空桌布。網路慢時最多等這麼久就先過去，改成顯示載入中。 */
const LONGEST_WAIT = 400
router.beforeResolve(async (to) => {
  if (to.name !== 'feature') return
  const load = getFeature(String(to.params.feature))?.screens?.[String(to.params.screen || 'home')]
  if (load) await Promise.race([loadScreen(load).catch(() => undefined), new Promise((done) => setTimeout(done, LONGEST_WAIT))])
})
