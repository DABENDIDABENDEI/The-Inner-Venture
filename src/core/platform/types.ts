export type PlatformKind = 'web' | 'android' | 'ios'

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
  /** 把檔案交給使用者（網頁版是下載）。 */
  saveFile(name: string, blob: Blob): void
}
