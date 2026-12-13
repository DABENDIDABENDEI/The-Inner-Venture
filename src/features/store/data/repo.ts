import type { Featured, SoonItem, ThemePack } from '../types'

export interface StoreRepo {
  featured(): Promise<Featured>
  packs(): Promise<ThemePack[]>
  soon(): Promise<SoonItem[]>
  /** 按「想要」或取消；回傳新的狀態 */
  toggleWish(id: string): Promise<SoonItem>
}
