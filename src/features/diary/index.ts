import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat, inbox } from './chat'
import { prompts } from './prompts'

export default defineFeature({
  id: 'diary',
  name: 'diary.name',
  icon: 'diary',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/ShelfScreen.vue'), book: () => import('./screens/BookScreen.vue'), write: () => import('./screens/WriteScreen.vue') },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'latest', size: '2x2', sizes: ['4x1'], component: () => import('./widgets/DiaryWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'diary_books', version: 1, backup: 'small', sync: true, count: 'diary.count.books' },
    { name: 'diary_pages', version: 1, backup: 'small', sync: true, count: 'diary.count.pages' },
  ],
  background: () => import('./logic/background'),
  emits: ['diary:changed', 'diary:written'],
  chat,
  tools,
  prompts,
  inbox,
})
