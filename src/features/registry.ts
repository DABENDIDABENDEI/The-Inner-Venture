// 功能註冊表：新增功能＝加一行；拿掉功能＝刪掉那一行和那個資料夾。
import type { FeatureManifest } from '@/core/feature'
import calendar from './calendar'
import sms from './sms'
import pomodoro from './pomodoro'
import music from './music'

export const FEATURES: FeatureManifest[] = [
  calendar,
  sms,
  pomodoro,
  music,
]
