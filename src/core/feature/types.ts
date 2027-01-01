// 功能模組 manifest 的型別。改欄位時要一起改外殼的讀取邏輯和 docs/adding-a-feature.md。
import type { Component } from 'vue'
import type { Locale } from '@/core/i18n'

type Lazy<T> = () => Promise<{ default: T }>
export type LazyComponent = Lazy<Component>

export type Permission = 'allow' | 'ask' | 'deny'
export type BackupMode = 'small' | 'stream' | false
export type WidgetSize = '2x2' | '4x2' | '4x4' | '4x1'

export interface WidgetDef {
  id: string
  /** 預設尺寸。 */
  size: WidgetSize
  /** 另外還能拉成的尺寸（編輯模式拖右下角）。組件會收到 `size` prop，要自己排好每一種。 */
  sizes?: WidgetSize[]
  component: LazyComponent
}

export interface TableDef {
  /** 和 `collection()` 存的名字一樣；分成好幾份存的（`chat_messages:<對話>`）寫冒號前面那段。 */
  name: string
  version: number
  backup: BackupMode
  sync: boolean
  /** 備份畫面上怎麼數這張表（語言檔 key，帶 {n}），例如「120 則訊息」。都不寫就顯示「n 項」。 */
  count?: string
  migrate?: Record<number, (row: unknown) => unknown>
}

/** 工具做完的結果：text 給 AI 看；brief 是給人看的一行。要放卡片進對話用 ctx.post。 */
export interface ToolResult { text: string; brief?: string }
export type ToolInput = Record<string, string>
/** signal：使用者按了停止。progress：做到哪裡了，寫在那一步下面（例如「3 / 12」）。 */
export interface ToolContext extends ChatLinkContext { signal: AbortSignal; progress: (text: string) => void }
/**
 * Agent 模式的工具：角色可以先用工具拿到結果，再決定下一步，一次交代的事能分好幾步做完。
 * name 全部功能不能重複，寫成「功能_做什麼」。label、icon 給人看；guide 給 AI 看（語言檔 key，使用者可以改），參數怎麼寫也寫在裡面。
 * kind：read 只看，write 會改東西。about：說的是自己 chat.knows 的哪一項；使用者不讓角色知道那一項時，這個工具也不給。
 * instead：Agent 模式開著時，用這個工具代替哪個 chat.actions（寫標記），同一件事才不會做兩次；使用者關掉那個動作時，這個工具也不給。
 * seconds：最多等幾秒，不寫就是 20。
 * input：參數名稱，後面加 ? 的可以不寫。收到的值一律是文字，自己轉。
 */
export interface ToolDef {
  name: string
  label: string
  icon: string
  guide: string
  kind: 'read' | 'write'
  input: string[]
  about?: string
  instead?: string
  seconds?: number
  defaultPermission: Permission
  run: (input: ToolInput, ctx: ToolContext) => Promise<ToolResult | string>
}

export interface LinkDef {
  id: string
  label: string
  on: string
  run: (payload: unknown, ctx: unknown) => void | Promise<void>
  defaultOn: boolean
}

/** 不是說話，是發生了一件事：拍一拍、改群名、改群暱稱、有人進群或離開、接受或拒絕了邀請、收下或退回了對方給的東西（text 是什麼東西）、付了錢。by／to 是 me 或角色 id，to 可以用逗號連好幾位。 */
export interface TalkEvent { kind: 'poke' | 'rename' | 'nick' | 'join' | 'leave' | 'accept' | 'decline' | 'take' | 'back' | 'paid' | 'unpaid'; by?: string; to?: string; text?: string }
/** 引用了哪一句。who 是 me 或角色 id，沒寫就是這段對話的角色。text 是當時的內容，原本那句刪掉了也看得到。 */
export interface TalkQuote { id: string; who?: string; text: string }
/** 表情包，name 是它的名稱（AI 看的是這個）。art：內建的哪一張；url：網路上的圖；都沒有就是自己上傳的，圖在訊息的 imageId。 */
export interface TalkSticker { name: string; art?: string; url?: string }
/** 語音訊息。seconds：大約幾秒。clip：錄下來的聲音；他的語音點了才做，所以沒有。heard：你聽過了。 */
export interface TalkVoice { seconds: number; clip?: string; heard?: boolean }
/** 一通電話，誰打的看訊息的 from。lines：電話裡說的話，me 是你說的。at：約好的時間（baby机 沒開著，錯過了）。 */
export interface TalkCall { state: 'done' | 'missed' | 'declined' | 'cancelled'; seconds?: number; at?: number; lines?: { me?: boolean; who?: string; text: string }[]; who?: string[] }
/** 角色在這次回覆裡順手多傳的一則：分享卡，或發生了一件事。first：放在他這次說的話前面（先收下紅包，才說謝謝）。 */
export interface TalkExtra { text?: string; share?: ShareCard; event?: TalkEvent; first?: boolean }
/**
 * 哪一段對話要資料。群聊或沒綁角色卡的對話沒有 characterId；群聊執行動作時是說話的那位。
 * personaId／userName：你在這段對話裡是誰、他怎麼叫你。
 * post：在這次回覆裡多放一則（分享卡、拍一拍）。只有聊天裡有，沒有的地方就不放。
 */
export interface ChatLinkContext { chatId: string; characterId?: string; personaId?: string; charName: string; userName: string; post?: (extra: TalkExtra) => void }

/** 分享到聊天的一張小卡。title／note 給人看，text 給 AI 看。 */
export interface ShareCard {
  title: string
  note?: string
  /** 封面漸層編號或圖片網址 */
  seed?: number
  src?: string
  /** 沒有封面時用的圖示。 */
  icon?: string
  text: string
  link?: FeatureLink
  /** 有就是邀請：對方可以接受或拒絕。 */
  invite?: CardInvite
  /** 有就用功能自己的卡片畫（紅包、禮物），不用一般的分享卡。 */
  view?: CardRef
  /** 他是寫什麼標記發出來的。聊天記錄裡照這個給他看，下次才會寫對。 */
  mark?: string
}
/** key 是「功能/chat.cards 的 id」，ref 是那個功能裡的編號：狀態（拆了沒）存在功能裡，不存在訊息裡。 */
export interface CardRef { key: string; ref: string }
export interface FeatureLink { feature: string; screen?: string; query?: Record<string, string> }
/** key 是「功能/邀請的 id」，detail 是邀請時寫的細節（歌名、約定的時間）。state 沒有就是還沒回應。 */
export interface CardInvite { key: string; detail?: string; state?: 'yes' | 'no' }

/**
 * 可以一起做的一件事：下一局棋、一起聽歌、約個時間。他在聊天裡寫 <invite>名稱｜細節</invite> 邀你，你也可以從「＋」邀他。
 * label：名稱，他就照這個寫。detail：細節怎麼寫（給 AI 看的語言檔 key）；沒有的話，「｜」後面就當成他想說的一句話。needs：沒寫細節就不能邀，「＋」裡也不列。
 * card：現在不能邀（看不懂時間、還沒有日記本）就回傳 undefined。text 只寫是什麼事，誰邀誰、答應了沒由聊天補上。
 * accept：答應時先做的事（記住和誰、記到日曆），做完才打開 link；沒有 link 的留在聊天裡。
 */
export interface InviteDef {
  id: string; label: string; icon: string; detail?: string; needs?: boolean
  card: (ctx: ChatLinkContext, detail: string) => Promise<ShareCard | undefined>
  accept?: (ctx: ChatLinkContext, detail: string) => Promise<void>
}
/** 對話裡的一位。 */
export interface TalkPerson { id: string; name: string; seed: number; avatarId?: string }
/**
 * 「＋」裡的一格，點了打開功能自己的抽屜（紅包、禮物這種要先填好才送的）。
 * component 收到 open（v-model）、context、people（這段對話的角色）、group（是不是群聊），填好後送出 `send: [card: ShareCard]`。
 */
export interface SheetDef { id: string; label: string; icon: string; component: LazyComponent }
/** 功能自己畫的卡片，配合 ShareCard.view。component 收到 card、mine（你發的）、context。功能停用時改用一般的分享卡。 */
export interface CardDef { id: string; component: LazyComponent }
/** 你們正在一起做的事：顯示在和他的聊天上方，點了回到那裡。same：字會一直變（剩幾分鐘、播到哪首）時，用來認出是同一件事，收起後才不會又冒出來。 */
export interface NowItem { icon: string; text: string; link: FeatureLink; same?: string }

/**
 * 他能做的事：他在回覆裡寫 <tag>內容</tag>，就會執行並從氣泡裡拿掉。
 * state：現在記了什麼，寫在說明下面，他才知道要不要問、要不要改。about：說的是 knows 的哪一項；使用者不讓他知道那一項時，state 和做過的都不說。
 * run 回傳改了什麼（會顯示，也讓他記得做過）；false 是本來就這樣，什麼都沒改，或已經用 post 顯示出來。
 * anywhere：不只聊天，短信和群聊裡也能做。group：also 是群聊裡也能做，only 是只有群聊裡能做，never 是連 anywhere 也不包括群聊。
 * ready：現在有沒有東西可以做（有沒有還沒收的紅包）；沒有就不寫進提示詞，省一點長度。
 */
export interface ChatAction {
  tag: string; label: string; short: string; icon: string; guide: string; groupGuide?: string; defaultOn: boolean; anywhere?: boolean; group?: 'also' | 'only' | 'never'
  about?: string
  ready?: (ctx: ChatLinkContext) => Promise<boolean>
  state?: (ctx: ChatLinkContext) => Promise<string>
  run: (text: string, ctx: ChatLinkContext) => Promise<string | false | void>
}

/** 功能和聊天的關聯。每一項都可以在聊天設定裡，按對話各自開關。label／short／guide 是語言檔 key；short 是開關上的短名稱（四個字內），icon 是 src/ui 的圖示名稱。 */
export interface ChatExtension {
  /** 他會知道的事：組提示詞時放進「近況」。回傳空字串就不放。solo：只和一位角色有關，群聊裡沒有這一項。 */
  knows?: { id: string; label: string; short: string; icon: string; defaultOn: boolean; solo?: boolean; build: (ctx: ChatLinkContext) => Promise<string> }[]
  /** 「＋」裡可以挑來分享的東西。 */
  shares?: { id: string; label: string; icon: string; list: (ctx: ChatLinkContext) => Promise<ShareCard[]> }[]
  actions?: ChatAction[]
  invites?: InviteDef[]
  sheets?: SheetDef[]
  cards?: CardDef[]
  now?: { id: string; build: (ctx: ChatLinkContext) => Promise<NowItem | undefined> }[]
}

/** 一段使用者可以改的提示詞。key 是語言檔 key；vars 是內文裡的 {變數}，要一個不漏地列出來。 */
export interface PromptText { key: string; label: string; vars?: string[] }

/** 聊天提示詞裡的一段資料。寫成 {{name}} 就能放進任何一組提示詞；使用者沒放時自動補在 place 的位置。回傳空字串就不放。 */
export interface PromptSlot { name: string; label: string; place: 'before' | 'after'; build: (ctx: ChatLinkContext) => Promise<string> }

/** 這個功能的提示詞接口。 */
export interface PromptExtension { slots?: PromptSlot[]; texts?: PromptText[] }

/** 一件還沒看的事：誰、說了什麼、點了去哪裡。count 是幾則，沒寫是 1。沒有 seed 就是 App 發的，用 App 的圖示代替頭像。 */
export interface InboxItem { id: string; name: string; text: string; at: number; link: FeatureLink; seed?: number; avatarId?: string; count?: number }

/** 一個可以放的歌單。cover 是 CSS 的 background。 */
export interface JukeboxList { id: string; name: string; count: number; cover: string; group: 'mine' | 'charts' }
export interface JukeboxSong { title: string; artist: string; cover: string }
/** 讓別的功能放音樂（番茄鐘）。song、playing、from 會跟著播放變，可以放進 computed；play 和 toggle 要在使用者按下的當下呼叫，手機才准出聲。 */
export interface Jukebox {
  song: () => JukeboxSong | undefined
  playing: () => boolean
  /** 正在放的是哪一個歌單。 */
  from: () => string | undefined
  lists: () => Promise<JukeboxList[]>
  /** 從頭放這個歌單。 */
  play: (listId: string) => Promise<void>
  /** 接著放：本來就是這個歌單就從停下來的地方繼續，不是才從頭放。 */
  resume: (listId: string) => Promise<void>
  toggle: () => void
  pause: () => void
  move: (by: 1 | -1) => void
  /** 自己去找歌、登入的地方。 */
  link: FeatureLink
}

export interface FeatureManifest {
  id: string
  /** 語言檔 key */
  name: string
  /** src/ui 的圖示名稱 */
  icon: string
  locales?: Partial<Record<Locale, () => Promise<{ default: Record<string, unknown> }>>>
  requires?: string[]
  /** 固定開著、不能關。給管理其他功能的應用商城用，關掉就沒有地方再打開了。 */
  alwaysOn?: boolean
  screens?: Record<string, LazyComponent>
  homeIcon?: { screen: string }
  widgets?: WidgetDef[]
  settings?: { component: LazyComponent; defaults?: Record<string, unknown> }
  data?: { mock: () => Promise<unknown>; real?: () => Promise<unknown> }
  tables?: TableDef[]
  chat?: ChatExtension
  tools?: ToolDef[]
  links?: LinkDef[]
  emits?: string[]
  /** 打開 App 後在背後跑的事（例如角色主動發短信）。啟動時呼叫一次；功能可能被關掉，做事前自己看 isUsable。 */
  background?: () => Promise<{ default: () => void }>
  /** 會放音樂的功能才有。用 useJukebox() 拿。 */
  jukebox?: Lazy<Jukebox>
  ai?: { slots: string[] }
  prompts?: PromptExtension
  /** 還沒看的（未讀訊息、剛送到的信）。桌面圖示的數字和鎖屏的通知都從這裡來；看過就不要再回傳。 */
  inbox?: () => Promise<InboxItem[]>
}
