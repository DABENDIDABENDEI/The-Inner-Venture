import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat } from './chat'
import { prompts } from './prompts'

export default defineFeature({
  id: 'space',
  name: 'space.name',
  icon: 'star',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/FeedScreen.vue'), post: () => import('./screens/PostScreen.vue'), person: () => import('./screens/PersonScreen.vue') },
  homeIcon: { screen: 'home' },
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'space_posts', version: 1, backup: 'small', sync: true, count: 'space.postCount' },
    { name: 'space_homes', version: 1, backup: 'small', sync: true },
    { name: 'space_people', version: 1, backup: 'small', sync: true },
  ],
  ai: { slots: ['space-post', 'space-comment'] },
  chat,
  tools,
  prompts,
})
