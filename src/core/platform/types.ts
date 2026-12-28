export type PlatformKind = 'web' | 'android' | 'ios'

/** 拿不到位置的原因：使用者沒有允許，或裝置拿不到。 */
export class LocateError extends Error {
  constructor(readonly reason: 'denied' | 'unavailable') { super(reason) }
}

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
  /** 把檔案交給使用者（網頁版是下載）。 */
  saveFile(name: string, blob: Blob): void
}
