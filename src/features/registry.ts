// 功能註冊表：新增功能＝加一行；拿掉功能＝刪掉那一行和那個資料夾。
import type { FeatureManifest } from '@/core/feature'
import calendar from './calendar'
import weather from './weather'
import sms from './sms'
import pomodoro from './pomodoro'
import music from './music'
import photoWall from './photo-wall'
import notes from './notes'
import diary from './diary'
import letters from './letters'
import wallet from './wallet'
import games from './games'
import chat from './chat'
import character from './character'
import persona from './persona'
import worldbook from './worldbook'
import prompts from './prompts'
import store from './store'
import space from './space'
import hisPhone from './his-phone'

export const FEATURES: FeatureManifest[] = [
  calendar,
  weather,
  sms,
  pomodoro,
  music,
  photoWall,
  notes,
  diary,
  letters,
  wallet,
  games,
  chat,
  character,
  persona,
  worldbook,
  prompts,
  store,
  space,
  hisPhone,
]
