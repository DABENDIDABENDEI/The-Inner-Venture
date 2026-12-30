export type PlatformKind = 'web' | 'android' | 'ios'

/** 拿不到位置的原因：使用者沒有允許，或裝置拿不到。 */
export class LocateError extends Error {
  constructor(readonly reason: 'denied' | 'unavailable') { super(reason) }
}

/** 系統通知的授權。unsupported：這個瀏覽器沒有這個功能。 */
export type NotifyState = 'granted' | 'denied' | 'default' | 'unsupported'

/**
 * 可以怎麼加到主畫面。done：已經是從主畫面打開的；ask：可以直接叫出系統的安裝視窗；
 * ios：iPhone、iPad 要自己從分享選單加；app：在別的 App 裡打開的，要先換到瀏覽器；menu：從瀏覽器選單加。
 */
export type InstallWay = 'done' | 'ask' | 'ios' | 'app' | 'menu'

export interface Platform {
  kind: PlatformKind
  isNative: boolean
  /** 有沒有滑鼠這類可 hover 的指標（電腦網頁版） */
  hasHover: boolean
  /** 支援的能力；不支援時畫面要顯示「這個平台不支援」 */
  supports: {
    backgroundRun: boolean
    localNotification: boolean
    share: boolean
    haptics: boolean
  }
  vibrate(ms?: number): void
  requestPersistentStorage(): Promise<boolean>
  /** 目前位置（會跳出系統的授權詢問，只在使用者按下時呼叫）。拿不到時丟出 LocateError。 */
  locate(): Promise<{ lat: number; lon: number }>
  notifyState(): NotifyState
  /** 問系統的授權，只在使用者按下時呼叫。 */
  askNotify(): Promise<NotifyState>
  notify(note: { title: string; body: string; tag: string; path?: string }): Promise<void>
  installWay(): InstallWay
  /** 可以怎麼加變了（瀏覽器準備好了、裝好了）就通知。 */
  onInstallChange(run: () => void): () => void
  /** 叫出系統的安裝視窗，只在使用者按下時呼叫。回傳有沒有裝。 */
  install(): Promise<boolean>
  /** 把檔案交給使用者（網頁版是下載）。 */
  saveFile(name: string, blob: Blob): void
}
