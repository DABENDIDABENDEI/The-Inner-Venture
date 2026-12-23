import { defineFeature } from '@/core/feature'
import { chat } from './chat'

export default defineFeature({
  id: 'music',
  name: 'music.name',
  icon: 'music',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
  },
  screens: {
    home: () => import('./screens/SearchScreen.vue'),
    library: () => import('./screens/LibraryScreen.vue'),
    collection: () => import('./screens/CollectionScreen.vue'),
    player: () => import('./screens/PlayerScreen.vue'),
  },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'now-playing', size: '4x2', sizes: ['2x2', '4x1'], component: () => import('./widgets/NowPlayingWidget.vue') }],
  data: { mock: () => import('./data/mock') },
  tables: [
    { name: 'music_tracks', version: 1, backup: 'small', sync: true },
    { name: 'music_collections', version: 1, backup: 'small', sync: true },
  ],
  ai: { slots: ['music-together-chat'] },
  chat,
})
