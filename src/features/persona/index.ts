import { defineFeature } from '@/core/feature'

export default defineFeature({
  id: 'persona',
  name: 'persona.name',
  icon: 'user',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/PersonaScreen.vue') },
  homeIcon: { screen: 'home' },
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'personas', version: 1, backup: 'small', sync: true }],
})
