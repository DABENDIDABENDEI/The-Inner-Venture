import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat, inbox } from './chat'
import { prompts } from './prompts'

export default defineFeature({
  id: 'wallet',
  name: 'wallet.name',
  icon: 'wallet',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/WalletScreen.vue') },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'purse', size: '2x2', sizes: ['4x2'], component: () => import('./widgets/WalletWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'wallet_deals', version: 1, backup: 'small', sync: true, count: 'wallet.count.deals' },
    { name: 'wallet_bills', version: 1, backup: 'small', sync: true, count: 'wallet.count.bills' },
    { name: 'wallet_purses', version: 1, backup: 'small', sync: true, count: 'wallet.count.purses' },
  ],
  background: () => import('./logic/background'),
  emits: ['wallet:changed', 'chat:event', 'companion:tell'],
  chat,
  tools,
  prompts,
  inbox,
})
