export interface Hearing {
  /** 聽到的字。final：這一句說完了。 */
  onText: (text: string, final: boolean) => void
  /** 音量 0～1，畫面用。瀏覽器內建的識別沒有。 */
  onLevel?: (level: number) => void
  /** 聽不下去了：沒給麥克風權限、不支援、斷線。 */
  onFail?: (why: 'denied' | 'unsupported' | 'network' | 'data') => void
  /** 一直錄到停下來為止，不照停頓切開（傳語音用）；通話要一句一句。 */
  whole?: boolean
}
/** stop：停下來，回傳還沒送出的字和錄到的聲音。pause：先不聽（對方在說話時）。 */
export interface Ear { stop: () => Promise<{ text: string; audio?: Blob }>; pause: (on: boolean) => void }
