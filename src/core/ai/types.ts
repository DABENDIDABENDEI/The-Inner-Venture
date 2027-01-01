// API 配置的資料形狀。所有功能（聊天、簡訊、日記……）之後都從這裡拿目前用的配置。
export type Provider = 'openai' | 'claude' | 'gemini' | 'openrouter' | 'custom'

/** 生成參數。use* 關掉時那個參數不送給 API。 */
export interface GenParams {
  temperature: number
  useTemperature: boolean
  maxTokens: number
  contextLength: number
  topP: number
  useTopP: boolean
  stream: boolean
}

export interface ApiProfile {
  id: string
  name: string
  provider: Provider
  endpoint: string
  apiKey: string
  /** 現在用的模型。 */
  model: string
  /** 常用的模型，可以隨時換；現在用的也在裡面。 */
  models?: string[]
  params: GenParams
}

export const DEFAULT_PARAMS: GenParams = {
  temperature: 1, useTemperature: true, maxTokens: 2048, contextLength: 32768, topP: 1, useTopP: false, stream: true,
}

export interface AiMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
  /** 附圖（data:image/…;base64,…）。 */
  images?: string[]
}

export type AiErrorKind = 'network' | 'auth' | 'rate' | 'http' | 'refusal' | 'length' | 'empty'
export class AiError extends Error {
  constructor(public kind: AiErrorKind, public detail = '', public status?: number) {
    super(`${kind}${status ? ` ${status}` : ''}${detail ? `: ${detail}` : ''}`)
    this.name = 'AiError'
  }
}
