import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat } from './chat'

export default defineFeature({
  id: 'notes',
  name: 'notes.name',
  icon: 'edit',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/ListScreen.vue'), edit: () => import('./screens/EditScreen.vue') },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'latest', size: '2x2', sizes: ['4x2'], component: () => import('./widgets/LatestWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [{ name: 'notes', version: 1, backup: 'small', sync: true }],
  ai: { slots: ['notes-diary'] },
  chat,
  tools,
})
