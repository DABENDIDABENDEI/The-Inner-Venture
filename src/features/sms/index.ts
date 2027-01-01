import { defineFeature } from '@/core/feature'
import { chat } from './chat'
import { inbox } from './inbox'
import { prompts } from './prompts'

export default defineFeature({
  id: 'sms',
  name: 'sms.name',
  icon: 'sms',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: {
    home: () => import('./screens/SmsHome.vue'),
    thread: () => import('./screens/ThreadScreen.vue'),
  },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'unread', size: '4x2', sizes: ['2x2'], component: () => import('./widgets/UnreadWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'sms_threads', version: 1, backup: 'small', sync: true, count: 'sms.count.threads' },
    { name: 'sms_messages', version: 1, backup: 'stream', sync: true, count: 'sms.count.messages' },
  ],
  chat,
  prompts,
  inbox,
  background: () => import('./logic/background'),
  ai: { slots: ['sms'] },
  emits: ['sms:changed'],
})
