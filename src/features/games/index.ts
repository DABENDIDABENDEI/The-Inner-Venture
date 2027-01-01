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
    en: () => import('./locales/en.json'),
  },
  screens: {
    home: () => import('./screens/HubScreen.vue'),
    board: () => import('./screens/BoardScreen.vue'),
    guess: () => import('./screens/GuessScreen.vue'),
    draw: () => import('./screens/DrawScreen.vue'),
    twenty: () => import('./screens/TwentyScreen.vue'),
    truth: () => import('./screens/TruthScreen.vue'),
  },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'continue', size: '4x1', sizes: ['2x2'], component: () => import('./widgets/ContinueWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'games_matches', version: 1, backup: 'small', sync: true, count: 'games.count.matches' },
    { name: 'games_rounds', version: 1, backup: 'small', sync: true, count: 'games.count.rounds' },
  ],
  chat,
  prompts,
  background: () => import('./logic/background'),
  emits: ['games:finished'],
  ai: { slots: ['games-host'] },
})
