// 功能註冊表：新增功能＝加一行；拿掉功能＝刪掉那一行和那個資料夾。
import type { FeatureManifest } from '@/core/feature'
import calendar from './calendar'
import sms from './sms'
import pomodoro from './pomodoro'
import music from './music'
import photoWall from './photo-wall'
import notes from './notes'
import games from './games'
import chat from './chat'

export const FEATURES: FeatureManifest[] = [
  calendar,
  sms,
  pomodoro,
  music,
  photoWall,
  notes,
  games,
  chat,
]
