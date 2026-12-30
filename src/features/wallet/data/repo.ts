import type { Bill, Deal, HisSide, NewBill, NewDeal } from '../types'

/** 只管資料。誰什麼時候收、收了要做什麼在 logic/flow.ts。寫入後都會發 wallet:changed。 */
export interface WalletRepo {
  /** 新的在前。 */
  deals(): Promise<Deal[]>
  deal(id: string): Promise<Deal | undefined>
  /** 開一筆，同時記帳。 */
  open(deal: NewDeal, bills: NewBill[]): Promise<Deal>
  /** 改一筆，同時記帳。change 回傳 undefined 就是不用改（例如已經收過了），也不記帳。 */
  change(id: string, change: (deal: Deal) => NewBill[] | undefined): Promise<Deal | undefined>
  /** 當作沒有發生過：連帳單一起拿掉。 */
  drop(id: string): Promise<void>
  /** 誰的帳單，新的在前。 */
  bills(who: string): Promise<Bill[]>
  /** 只記帳。給了 id 而且記過的就略過，回傳有沒有記。 */
  log(bill: NewBill): Promise<boolean>
  /** 還有多少（分）。角色沒設定過就是 undefined。 */
  balance(who: string): Promise<number | undefined>
  /** 角色手機更新時：第一次知道他有多少錢就記下來；之後照他自己的開銷加減。 */
  tally(characterId: string, cents: number | undefined, spent: number): Promise<void>
  hisSide(characterId: string): Promise<HisSide>
}
