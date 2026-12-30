// 平台差異全部包在這裡。原生 App（Capacitor）的實作在階段 6 加入。
import { createWebPlatform } from './web'
import type { Platform } from './types'

export const platform: Platform = createWebPlatform()
export { LocateError } from './types'
export type { InstallWay, NotifyState, Platform, PlatformKind } from './types'
