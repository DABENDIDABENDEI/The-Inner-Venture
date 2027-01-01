import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat, inbox } from './chat'
import { prompts } from './prompts'

export default defineFeature({
  id: 'letters',
  name: 'letters.name',
  icon: 'mail',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/MailboxScreen.vue'), letter: () => import('./screens/LetterScreen.vue'), write: () => import('./screens/WriteScreen.vue') },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'mailbox', size: '2x2', sizes: ['4x1'], component: () => import('./widgets/MailWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'letters', version: 1, backup: 'small', sync: true, count: 'letters.count.letters' }],
  background: () => import('./logic/background'),
  emits: ['letters:changed'],
  chat,
  tools,
  prompts,
  inbox,
})
