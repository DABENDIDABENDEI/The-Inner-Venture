import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat } from './chat'

export default defineFeature({
  id: 'pomodoro',
  name: 'pomodoro.name',
  icon: 'timer',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: {
    home: () => import('./screens/FocusScreen.vue'),
    history: () => import('./screens/HistoryScreen.vue'),
  },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'timer', size: '4x2', sizes: ['2x2', '4x1'], component: () => import('./widgets/TimerWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'pomodoro_sessions', version: 1, backup: 'small', sync: true },
    { name: 'pomodoro_talk', version: 1, backup: 'small', sync: true },
  ],
  ai: { slots: ['pomodoro-chat'] },
  prompts: { texts: [{ key: 'pomodoro.ask', label: 'pomodoro.askLabel', vars: ['user', 'task', 'minutes', 'text'] }, { key: 'pomodoro.after', label: 'pomodoro.afterLabel', vars: ['user', 'task', 'minutes'] }] },
  emits: ['pomodoro:finished'],
  background: () => import('./logic/background'),
  chat,
  tools,
})
