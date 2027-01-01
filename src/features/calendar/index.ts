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
    en: () => import('./locales/en.json'),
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
    { name: 'calendar_remarks', version: 1, backup: 'small', sync: true },
  ],
  emits: ['calendar:task-done', 'calendar:changed'],
  background: () => import('./logic/background'),
  chat,
  tools,
  prompts: {
    texts: [
      { key: 'calendar.ai.mood', label: 'calendar.ai.labels.mood', vars: ['user', 'mood'] },
      { key: 'calendar.ai.period', label: 'calendar.ai.labels.period', vars: ['user'] },
      { key: 'calendar.ai.date', label: 'calendar.ai.labels.date', vars: ['user', 'text'] },
      { key: 'calendar.ai.cheer', label: 'calendar.ai.labels.cheer', vars: ['user', 'list', 'talk'] },
      { key: 'calendar.ai.cheerAll', label: 'calendar.ai.labels.cheerAll', vars: ['user', 'list', 'talk'] },
      { key: 'calendar.ai.answer', label: 'calendar.ai.labels.answer', vars: ['user', 'list', 'talk', 'said'] },
    ],
  },
})
