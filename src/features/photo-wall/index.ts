import { defineFeature } from '@/core/feature'
import { chat } from './chat'

export default defineFeature({
  id: 'photo-wall',
  name: 'photo-wall.name',
  icon: 'photo',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/WallScreen.vue') },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'grid', size: '2x2', sizes: ['4x2'], component: () => import('./widgets/GridWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'photos', version: 1, backup: 'stream', sync: true }],
  chat,
})
