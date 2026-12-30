/** 誰來念：system 是瀏覽器內建的，不用設定也不花錢；其他是線上的語音服務。加一家＝在 engines/ 多一個檔案，再放進 ENGINES。 */
export type VoiceKind = 'system' | 'openai' | 'minimax'
/** 怎麼聽你說話：system 用瀏覽器的語音識別；api 錄音後交給 OpenAI 相容的服務轉成文字；off 不用麥克風。 */
export type EarKind = 'system' | 'api' | 'off'

/** 線上服務的連線資料。密鑰另外存，不進備份。 */
export interface VoiceApi { endpoint: string; model: string; voice: string }
export interface VoiceSettings {
  kind: VoiceKind
  /** 語速，1 是正常。 */
  speed: number
  apis: Record<Exclude<VoiceKind, 'system'>, VoiceApi>
  /** 內建語音用哪一個；沒選就自動挑中文的。 */
  systemVoice: string
  ears: EarKind
  /** 語音識別的模型，用 openai 那組的端點和密鑰。 */
  earModel: string
  /** 角色傳語音時，下面要不要直接寫出文字。 */
  words: boolean
}
/** 某位角色自己的聲音；沒設的照整體設定。voices 照服務分開記，換服務再換回來還在。 */
export interface PersonVoice { voices?: Partial<Record<VoiceKind, string>>; speed?: number; pitch?: number }
export interface VoiceOption { id: string; label: string; note?: string }

/** 念一句話需要的。pitch：-12～12 半音。 */
export interface SpeechJob { text: string; voice: string; speed: number; pitch: number; api: VoiceApi; apiKey: string; signal?: AbortSignal }
export interface Engine {
  id: VoiceKind
  ready: (api: VoiceApi, apiKey: string) => boolean
  voices: (api: VoiceApi, apiKey: string) => Promise<VoiceOption[]>
  /** 直接念出來的（內建）；線上的不寫，用 make 拿到聲音檔再播。 */
  say?: (job: SpeechJob, onStart: () => void) => Promise<void>
  make?: (job: SpeechJob) => Promise<Blob>
}
export type VoiceErrorCode = 'setup' | 'key' | 'limit' | 'network' | 'data' | 'play' | 'denied' | 'unsupported'
export class VoiceError extends Error {
  constructor(readonly code: VoiceErrorCode, cause?: unknown) { super(code, { cause }) }
}
