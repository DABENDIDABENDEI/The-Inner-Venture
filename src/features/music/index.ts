import { defineFeature } from '@/core/feature'
import { tools } from './agent'
import { chat } from './chat'

export default defineFeature({
  id: 'music',
  name: 'music.name',
  icon: 'music',
  locales: {
    'zh-CN': () => import('./locales/zh-CN.json'),
    'zh-TW': () => import('./locales/zh-TW.json'),
    en: () => import('./locales/en.json'),
  },
  screens: {
    home: () => import('./screens/SearchScreen.vue'),
    library: () => import('./screens/LibraryScreen.vue'),
    collection: () => import('./screens/CollectionScreen.vue'),
    player: () => import('./screens/PlayerScreen.vue'),
    source: () => import('./screens/SourceScreen.vue'),
  },
  homeIcon: { screen: 'home' },
  widgets: [{ id: 'now-playing', size: '4x2', sizes: ['2x2', '4x1'], component: () => import('./widgets/NowPlayingWidget.vue') }],
  // 音樂沒有範例資料：假資料模式開著時也是真的歌。
  data: { mock: () => import('./data/library') },
  tables: [
    { name: 'music_lists', version: 1, backup: 'small', sync: true, count: 'music.backup.lists' },
    { name: 'music_songs', version: 1, backup: 'small', sync: true, count: 'music.backup.songs' },
    { name: 'music_heard', version: 1, backup: 'small', sync: true },
    { name: 'music_queue', version: 1, backup: false, sync: false },
    { name: 'music_together', version: 1, backup: 'small', sync: true },
  ],
  jukebox: () => import('./jukebox'),
  ai: { slots: ['music-together-chat'] },
  chat,
  tools,
  prompts: { texts: [{ key: 'music.after', label: 'music.afterLabel', vars: ['user', 'minutes', 'song'] }] },
})
