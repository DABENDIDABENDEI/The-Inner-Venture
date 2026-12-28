import { defineFeature } from '@/core/feature'
import { chat } from './chat'
import { prompts } from './prompts'

export default defineFeature({
  id: 'games',
  name: 'games.name',
  icon: 'gamepad',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
  },
  screens: {
    home: () => import('./screens/HubScreen.vue'),
    guess: () => import('./screens/GuessScreen.vue'),
    board: () => import('./screens/BoardScreen.vue'),
  },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'continue', size: '4x1', sizes: ['2x2'], component: () => import('./widgets/ContinueWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'games_progress', version: 1, backup: 'small', sync: true },
    { name: 'games_matches', version: 1, backup: 'small', sync: true, count: 'games.count.matches' },
  ],
  chat,
  prompts,
  background: () => import('./logic/background'),
  ai: { slots: ['games-host'] },
})
