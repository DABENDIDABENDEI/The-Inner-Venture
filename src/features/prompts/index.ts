import { defineFeature } from '@/core/feature'

export default defineFeature({
  id: 'prompts',
  name: 'prompts.name',
  icon: 'bulb',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/PromptsScreen.vue'), preview: () => import('./screens/PreviewScreen.vue'), texts: () => import('./screens/TextsScreen.vue') },
  homeIcon: { screen: 'home' },
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'prompt_presets', version: 1, backup: 'small', sync: true }],
})
