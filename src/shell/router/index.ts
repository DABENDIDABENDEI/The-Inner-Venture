import { createRouter, createWebHashHistory } from 'vue-router'
import HomeScreen from '../screens/HomeScreen.vue'
import FeatureScreenHost from '../screens/FeatureScreenHost.vue'

export const router = createRouter({
  // hash 模式：PWA 和原生 App 都不需要伺服器改寫網址；#safe 是安全模式，先保留。
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeScreen },
    { path: '/app/:feature/:screen?', name: 'feature', component: FeatureScreenHost },
    { path: '/settings', name: 'settings', component: () => import('../screens/SettingsScreen.vue') },
    { path: '/beautify', name: 'theme-studio', component: () => import('../screens/ThemeStudioScreen.vue') },
    { path: '/settings/theme', redirect: '/beautify' },
    { path: '/settings/api', name: 'settings-api', component: () => import('../screens/ApiProfilesScreen.vue') },
    { path: '/settings/api/:id', name: 'settings-api-edit', component: () => import('../screens/ApiProfileEditScreen.vue') },
    { path: '/settings/backup', name: 'settings-backup', component: () => import('../screens/BackupScreen.vue') },
    { path: '/settings/storage', name: 'settings-storage', component: () => import('../screens/StorageScreen.vue') },
    { path: '/settings/features', name: 'settings-features', component: () => import('../screens/FeaturesScreen.vue') },
    { path: '/dev/gallery', name: 'gallery', component: () => import('../screens/GalleryScreen.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
