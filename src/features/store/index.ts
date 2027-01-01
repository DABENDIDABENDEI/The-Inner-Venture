import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat } from './chat'

export default defineFeature({
  id: 'store',
  name: 'store.name',
  icon: 'bag',
  alwaysOn: true,
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/StoreScreen.vue'), item: () => import('./screens/ItemScreen.vue') },
  homeIcon: { screen: 'home' },
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'store_wishes', version: 1, backup: 'small', sync: false }],
  chat,
  tools,
})
