export const HIS_APPS = ['memo', 'wallet', 'usage', 'calls', 'chats', 'browser', 'album', 'music'] as const
export type HisAppId = (typeof HIS_APPS)[number]
export const TONES = ['dusk', 'mist', 'moss', 'sand', 'rose', 'ink'] as const
export type Tone = (typeof TONES)[number]

/** 鎖屏密碼和鎖屏上的提示。沒有就是沒設密碼。open：解開後顯示這組數字的意思。give：連錯幾次後他說的話。 */
export interface Lock { code: string; hint: string; open?: string; give?: string }
/** 桌布：wall 是畫面裡有什麼，assetId 是你傳給他的真的照片。 */
export interface Look { tone?: Tone; wall?: string; assetId?: string }
/** at 是寫下的時間；很早以前存的只有 date 那幾個字。 */
export interface Memo { id: string; title: string; body: string; at?: number; date?: string; pinned?: boolean }
/** what：畫面裡有什麼。assetId：你在聊天裡傳給他的真的照片。gone：在「最近刪除」裡，還剩幾天。secret：刪掉的原因。 */
export interface AlbumShot { id: string; what: string; note?: string; at: number; assetId?: string; gone?: number; secret?: string }
/** gone：他送出後又收回的。you：你用他的手機代他發的。 */
export interface ChatLine {
  from: 'him' | 'them'; text: string; gone?: boolean; you?: boolean
  /** 來自聊天的真的訊息：語音、照片（assetId）、通話、分享。 */
  kind?: 'voice' | 'photo' | 'call' | 'card'
  /** 紅包、禮物這種卡片前面的圖示。 */
  icon?: string
  assetId?: string
  /** 群聊裡是誰說的。 */
  by?: Face
}
export interface Face { name: string; seed: number; avatarId?: string }
/** group：他和你都在的群聊，內容來自聊天。muted：他在群裡被禁言。 */
export interface ChatLog { id: string; name: string; seed: number; avatarId?: string; at: number; lines: ChatLine[]; group?: boolean; muted?: boolean }
export interface Visit { id: string; kind: 'search' | 'page'; text: string; at: number }
export interface Song { id: string; name: string; artist: string; at: number }
/** amount：花掉的寫負數。 */
export interface Bill { id: string; what: string; amount: number; at: number }
/** 一通電話。out：他打出去的。seconds：0 是沒接通。mail：對方留下的語音留言。ours：和你的，來自聊天。 */
export interface PhoneCall { id: string; name: string; at: number; seconds: number; out?: boolean; mail?: string; ours?: boolean }
/** 打好沒送出的話。old 是前面改過的，舊的在前。 */
export interface Draft { text: string; old: string[]; at: number }
/** 今天的使用時間。apps 的 minutes 由多到少。 */
export interface Usage { at: number; pickups: number; note: string; apps: { name: string; minutes: number }[] }
/** 你們的小本子裡的一件事（來自聊天）。 */
export interface OurNote { id: string; text: string; by: 'him' | 'me'; done?: boolean }

/** 鎖屏上的一則通知。app：點了會打開哪裡。 */
export interface Notice { id: string; app: HisAppId; item?: string; from: string; seed: number; avatarId?: string; text: string; at: number }
export interface LockInfo { lock?: Lock; notices: Notice[] }

/** 他收藏的你說過的話。at 是你說的時間；group 是在哪個群說的。 */
export interface KeptLine { text: string; at: number; group?: string }
/** 他的錢包：他自己的開銷，加上錢包 App 裡和你有關的帳、你送他的禮物。cents 是餘額，還不知道就沒有。 */
export interface HisGift { id: string; name: string; art: string; note: string; at: number }
export interface HisMoney { bills: Bill[]; gifts: HisGift[]; cents?: number }
export interface HisAppData {
  memo: { memos: Memo[]; ours: OurNote[] }
  wallet: HisMoney
  usage: Usage[]
  calls: PhoneCall[]
  chats: { logs: ChatLog[]; draft?: Draft; kept?: KeptLine[] }
  browser: Visit[]
  album: AlbumShot[]
  music: Song[]
}

/** 一次多出來的內容。沒有 id，放進去時才給。 */
export interface PhoneNews {
  lock?: Lock
  look?: Look
  draft?: Draft
  usage?: Usage
  memos: Omit<Memo, 'id'>[]
  shots: Omit<AlbumShot, 'id'>[]
  visits: Omit<Visit, 'id'>[]
  songs: Omit<Song, 'id'>[]
  bills: Omit<Bill, 'id'>[]
  /** 他現在有多少錢（元）。 */
  balance?: number
  calls: Omit<PhoneCall, 'id'>[]
  chats: { name: string; at: number; lines: ChatLine[] }[]
}

/** 你上次拿起這支手機的時間、打開過的 App、看到的東西。known：他發現了。 */
export interface Peek { at: number; apps: HisAppId[]; found?: string[]; known?: boolean }
/** 被發現的機會。 */
export const CATCHES = ['never', 'some', 'always'] as const
export type Catch = (typeof CATCHES)[number]
/** 每位角色一筆。madeAt：上次更新內容的時間。every：打開時隔幾小時就更新，0 是關閉。fresh：有新內容、你還沒打開看的。secrets：你已經找到的。 */
export interface PhoneRow {
  id: string
  lock?: Lock
  look?: Look
  draft?: Draft
  usage?: Usage
  shots: AlbumShot[]
  visits: Visit[]
  songs: Song[]
  bills: Bill[]
  calls: PhoneCall[]
  chats: ChatLog[]
  madeAt?: number
  every?: number
  catch?: Catch
  fresh?: HisAppId[]
  peek?: Peek
  secrets?: string[]
}
/** 他手機裡有的東西，不含和你的聊天。 */
export interface PhoneContents extends PhoneRow { memos: Memo[] }
