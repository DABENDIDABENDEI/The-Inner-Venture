import type { GiftArt } from '@/core/gifts'

export const KINDS = ['red', 'transfer', 'gift'] as const
export type DealKind = (typeof KINDS)[number]
/** 包裝。換了封口、圖案、邊緣和配色，三種東西共用；加一款見 docs/theming.md。 */
export const WRAPS = ['cloth', 'star', 'stamp', 'comic', 'night'] as const
export type Wrap = (typeof WRAPS)[number]
/** 群紅包發給所有人時，to 寫這個。 */
export const ALL = 'all'
export interface Item { name: string; art: GiftArt }
/** 誰拿到多少（分）。群紅包是陸續被領走的，at 比現在晚就是還沒輪到。 */
export interface Take { who: string; cents: number; at: number }

/**
 * 你和角色之間的一筆：紅包、轉帳或禮物。from、to 是 me、角色 id 或 ALL。金額都用「分」，不會有小數誤差。
 * 狀態只存在這裡，聊天裡的卡片只記編號。
 */
export interface Deal {
  id: string
  kind: DealKind
  from: string
  to: string
  chatId: string
  cents: number
  /** 祝福語、備註，或禮物小卡上的話。 */
  note: string
  item?: Item
  wrap?: Wrap
  /** from 想要這個，請 to 付錢。 */
  ask?: boolean
  /** 群紅包分成幾份。 */
  parts?: number
  takes: Take[]
  at: number
  /** 沒有就是還沒收。done 收下了，back 退回，late 過期退回。 */
  state?: 'done' | 'back' | 'late'
  endAt?: number
  /** 他訂好、晚一點才送到的禮物。arrived 之前只有他知道。 */
  dueAt?: number
  arrived?: boolean
  /** 他回了幾次話都沒說要不要收。 */
  missed?: number
  sample?: boolean
}
export type NewDeal = Omit<Deal, 'id' | 'at' | 'takes'> & { takes?: Take[] }

export const BILLS = ['start', 'top', 'bank', 'red', 'transfer', 'gift', 'back', 'focus', 'game', 'plan', 'diary'] as const
export type BillKind = (typeof BILLS)[number]
/** 帳單上的一筆。who 是誰的錢包，cents 花掉的是負數，other 是對方，text 是禮物、計劃或遊戲的名稱，deal 是哪一筆往來。 */
export interface Bill { id: string; who: string; kind: BillKind; cents: number; at: number; other?: string; text?: string; art?: GiftArt; deal?: string }
export type NewBill = Omit<Bill, 'id' | 'at'> & { id?: string; at?: number }
/** 角色在 at 那時候有多少錢；之後的照帳單加減。你的從 0 開始，全部照帳單。 */
export interface Purse { id: string; cents: number; at: number }

/** 角色手機裡的錢包要的：和你有關的帳、你送他的東西。 */
export interface HisSide { cents?: number; bills: { id: string; what: string; amount: number; at: number }[]; gifts: { id: string; name: string; art: GiftArt; note: string; at: number }[] }
