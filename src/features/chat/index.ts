import { defineFeature } from '@/core/feature'
import { tools } from './agentTools'
import { chat } from './chat'
import { inbox } from './inbox'
import { prompts } from './prompts'

export default defineFeature({
  id: 'chat',
  name: 'chat.name',
  icon: 'chat',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/ListScreen.vue'), room: () => import('./screens/RoomScreen.vue'), settings: () => import('./screens/SettingsScreen.vue'), group: () => import('./screens/GroupScreen.vue'), look: () => import('./screens/LookScreen.vue'), agent: () => import('./screens/AgentScreen.vue'), stickers: () => import('./screens/StickerScreen.vue'), history: () => import('./screens/HistoryScreen.vue'), call: () => import('./screens/CallScreen.vue') },
  homeIcon: { screen: 'home' },
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'chat_threads', version: 1, backup: 'small', sync: true, count: 'chat.count.threads' },
    { name: 'chat_messages', version: 1, backup: 'stream', sync: true, count: 'chat.count.messages' },
    { name: 'chat_stickers', version: 1, backup: 'small', sync: true, count: 'chat.count.stickers' },
    { name: 'chat_looks', version: 1, backup: 'small', sync: true, count: 'chat.count.looks' },
  ],
  chat,
  tools,
  prompts,
  inbox,
  background: () => import('./logic/background'),
  emits: ['chat:changed', 'chat:blocked', 'chat:reply-finished'],
  ai: { slots: ['chat-reply', 'chat-summary'] },
})
