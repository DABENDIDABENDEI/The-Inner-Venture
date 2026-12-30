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

/** 不是說話，是發生了一件事：拍一拍、改群名、改群暱稱、有人進群或離開。by／to 是 me 或角色 id，to 可以用逗號連好幾位。 */
export interface TalkEvent { kind: 'poke' | 'rename' | 'nick' | 'join' | 'leave'; by?: string; to?: string; text?: string }
/** 語音訊息。seconds：大約幾秒。clip：錄下來的聲音；他的語音點了才做，所以沒有。heard：你聽過了。 */
export interface TalkVoice { seconds: number; clip?: string; heard?: boolean }
/** 一通電話，誰打的看訊息的 from。lines：電話裡說的話，me 是你說的。at：約好的時間（baby机 沒開著，錯過了）。 */
export interface TalkCall { state: 'done' | 'missed' | 'declined' | 'cancelled'; seconds?: number; at?: number; lines?: { me?: boolean; text: string }[] }
/** 角色在這次回覆裡順手多傳的一則：分享卡，或發生了一件事。 */
export interface TalkExtra { text?: string; share?: ShareCard; event?: TalkEvent }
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
  link?: { feature: string; screen?: string; query?: Record<string, string> }
}

/**
 * 他能做的事：他在回覆裡寫 <tag>內容</tag>，就會執行並從氣泡裡拿掉。
 * state：現在記了什麼，寫在說明下面，他才知道要不要問、要不要改。about：說的是 knows 的哪一項；使用者不讓他知道那一項時，state 和做過的都不說。
 * run 回傳改了什麼（會顯示，也讓他記得做過）；false 是本來就這樣，什麼都沒改，或已經用 post 顯示出來。
 * anywhere：不只聊天，短信和群聊裡也能做。group：also 是群聊裡也能做，only 是只有群聊裡能做，never 是連 anywhere 也不包括群聊。
 */
export interface ChatAction {
  tag: string; label: string; short: string; icon: string; guide: string; defaultOn: boolean; anywhere?: boolean; group?: 'also' | 'only' | 'never'
  about?: string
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
}

/** 一段使用者可以改的提示詞。key 是語言檔 key；vars 是內文裡的 {變數}，要一個不漏地列出來。 */
export interface PromptText { key: string; label: string; vars?: string[] }

/** 聊天提示詞裡的一段資料。寫成 {{name}} 就能放進任何一組提示詞；使用者沒放時自動補在 place 的位置。回傳空字串就不放。 */
export interface PromptSlot { name: string; label: string; place: 'before' | 'after'; build: (ctx: ChatLinkContext) => Promise<string> }

/** 這個功能的提示詞接口。 */
export interface PromptExtension { slots?: PromptSlot[]; texts?: PromptText[] }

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
  ai?: { slots: string[] }
  prompts?: PromptExtension
}
