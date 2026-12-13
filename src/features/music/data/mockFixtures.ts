// 假資料：歌、收藏夾、歌詞。只給 mock.ts 用。
import type { Collection, LyricLine, Track } from '../types'

const t = (id: string, title: string, artist: string, duration: number, cover: number, faved: boolean, extra: Partial<Track> = {}): Track =>
  ({ id, title, artist, duration, cover, faved, ...extra })

export const TRACKS: Track[] = [
  t('t1', '小猫歌', '暹罗', 238, 0, true),
  t('t2', '水底的月亮', '雾岛', 251, 1, true, { tag: 'original', album: '水底的月亮' }),
  t('t3', '半睡半醒', '小猫', 207, 2, true),
  t('t4', '雨落在心里', '白日梦乐团', 263, 3, true),
  t('t5', '蓝色泳池', '雾岛', 199, 4, true),
  t('t6', '四点四十四', '暹罗', 244, 5, true),
  t('t7', '梦游', 'Lune', 221, 6, true),
  t('t8', '在水底睡着', '白日梦乐团', 232, 1, true, { note: '单曲' }),
  t('t9', '给水底的你', '小猫', 215, 0, true, { album: '半睡半醒' }),
  t('t10', '猫咪的午后', '暹罗', 186, 3, true),
  t('t11', '薄暮', '雾岛', 240, 2, true),
  t('t12', '晚安，水母', 'Lune', 228, 4, true),
  t('t13', '水底的月亮 (Live)', '雾岛', 266, 1, false, { tag: 'live', note: '2026 夏日场' }),
  t('t14', '水底来信', 'Lune', 210, 6, false, { album: '梦游' }),
  t('t15', '月亮掉进水底', '暹罗', 197, 5, false, { note: '单曲' }),
  t('t16', '水底的月亮 (伴奏)', '雾岛', 251, 3, false, { note: '伴奏' }),
]

export const COLLECTIONS: Collection[] = [
  { id: 'c1', name: '常听', note: '最近更新 今天', count: 12, cover: 1, whisper: 'the songs that stay', minutes: 41, created: '2026.10' },
  { id: 'c2', name: '深夜失眠', note: '只在凌晨听', count: 8, cover: 5, whisper: 'awake at 4:44', minutes: 29, created: '2026.09' },
  { id: 'c3', name: '下雨天', note: '雨声配歌', count: 15, cover: 3, whisper: 'raining in my heart', minutes: 58, created: '2026.08' },
  { id: 'c4', name: '和他一起听过', note: '一起听 520 分钟', count: 21, cover: 6, whisper: 'two pairs of ears', minutes: 80, created: '2026.06' },
  { id: 'c5', name: '通勤路上', note: '公车窗边', count: 17, cover: 4, whisper: 'window seat', minutes: 63, created: '2026.05' },
  { id: 'c6', name: '想哭的时候', note: '不用忍', count: 6, cover: 2, whisper: 'let it rain', minutes: 22, created: '2026.04' },
]

export const PLAYLISTS: Collection[] = [
  { id: 'p1', name: '深夜歌单', note: '12 首 · 他做的', count: 12, cover: 6 },
  { id: 'p2', name: '番茄钟专注', note: '25 分钟刚好', count: 7, cover: 3 },
  { id: 'p3', name: '雾岛全集', note: '128 首', count: 128, cover: 1 },
]

export const LYRICS: LyricLine[] = [
  { at: 0, text: '灯还亮着　你先睡吧' },
  { at: 22, text: '窗外的雨　落成一片海' },
  { at: 45, text: '我在水底　数着心跳' },
  { at: 70, text: '把今天　轻轻折好' },
  { at: 96, text: '梦里的猫　跳过月亮' },
  { at: 120, text: '醒来的时候' },
  { at: 140, text: '你还在吗' },
  { at: 170, text: '鱼游过我的睡眠' },
  { at: 200, text: '光一直在落下' },
]
