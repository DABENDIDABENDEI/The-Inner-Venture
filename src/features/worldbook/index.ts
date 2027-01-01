import { defineFeature } from '@/core/feature'

export default defineFeature({
  id: 'worldbook',
  name: 'worldbook.name',
  icon: 'book',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: {
    edit: () => import('./screens/EditScreen.vue'),
    home: () => import('./screens/ShelfScreen.vue'),
    book: () => import('./screens/BookScreen.vue'),
  },
  homeIcon: { screen: 'home' },
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'worldbooks', version: 1, backup: 'small', sync: true }],
})
