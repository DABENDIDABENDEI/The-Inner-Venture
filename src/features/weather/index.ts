import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat } from './chat'

export default defineFeature({
  id: 'weather',
  name: 'weather.name',
  icon: 'cloud-sun',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: { home: () => import('./screens/WeatherScreen.vue') },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'now', size: '2x2', sizes: ['4x2', '4x1'], component: () => import('./widgets/NowWidget.vue') }],
  // 天氣沒有範例資料：假資料模式開著時也是真的天氣。
  data: { mock: () => import('./data/live') },
  tables: [{ name: 'weather_cache', version: 1, backup: false, sync: false }],
  chat,
  tools,
})
