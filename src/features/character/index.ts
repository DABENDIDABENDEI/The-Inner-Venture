import { defineFeature } from '@/core/feature'

export default defineFeature({
  id: 'character',
  name: 'character.name',
  icon: 'card-write',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/ListScreen.vue'), edit: () => import('./screens/EditScreen.vue') },
  homeIcon: { screen: 'home' },
  data: { mock: () => import('./data/mock') },
  prompts: { texts: [{ key: 'character.draft.system', label: 'character.draft.promptLabel' }] },
  tables: [{ name: 'characters', version: 1, backup: 'small', sync: true, count: 'character.cardCount' }],
})
