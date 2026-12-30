import type { Featured, SoonItem } from '../types'

export interface StoreRepo {
  featured(): Promise<Featured>
  soon(): Promise<SoonItem[]>
  /** 按「想要」或取消；回傳新的狀態 */
  toggleWish(id: string): Promise<SoonItem>
}
