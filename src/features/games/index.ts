import { defineFeature } from '@/core/feature'

export default defineFeature({
  id: 'games',
  name: 'games.name',
  icon: 'gamepad',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
  },
  screens: { home: () => import('./screens/HubScreen.vue'), guess: () => import('./screens/GuessScreen.vue') },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'continue', size: '4x1', sizes: ['2x2'], component: () => import('./widgets/ContinueWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'games_progress', version: 1, backup: 'small', sync: true }],
  ai: { slots: ['games-host'] },
})
