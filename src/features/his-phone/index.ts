import { defineFeature } from '@/core/feature'
import { chat } from './chat'
import { prompts } from './prompts'

export default defineFeature({
  id: 'his-phone',
  name: 'his-phone.name',
  icon: 'phone',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/DeskScreen.vue'), phone: () => import('./screens/PhoneScreen.vue'), app: () => import('./screens/PeekScreen.vue') },
  homeIcon: { screen: 'home' },
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'his_phone_memos', version: 1, backup: 'small', sync: true },
    { name: 'his_phone_phones', version: 1, backup: 'small', sync: true },
  ],
  ai: { slots: ['his-phone-refresh'] },
  chat,
  prompts,
})
