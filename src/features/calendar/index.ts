import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat } from './chat'

export default defineFeature({
  id: 'calendar',
  name: 'calendar.name',
  icon: 'calendar',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
  },
  screens: {
    home: () => import('./screens/MonthScreen.vue'),
    day: () => import('./screens/DayScreen.vue'),
  },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'month', size: '4x4', sizes: ['4x2', '2x2'], component: () => import('./widgets/MonthWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'calendar_marks', version: 1, backup: 'small', sync: true },
    { name: 'calendar_tasks', version: 1, backup: 'small', sync: true },
  ],
  emits: ['calendar:task-done'],
  background: () => import('./logic/background'),
  chat,
  tools,
})
