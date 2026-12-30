import type { ToolDef } from '@/core/feature'

/** 一個能用的工具，和它是哪個功能的。 */
export interface AgentTool extends ToolDef { app: string }
/** waiting：等你同意；skipped：剛才做過一樣的，沒有再做。 */
export type StepState = 'waiting' | 'running' | 'done' | 'failed' | 'denied'
/** 做的一步。會存進訊息裡，之後點開還看得到。label 是當時的名稱；ask 是用什麼去做；brief、text 是結果。 */
export interface AgentStep {
  id: string; tool: string; label: string; icon: string; state: StepState
  write?: boolean; ask?: string; brief?: string; text?: string
  /** 群聊裡是哪一位做的。 */
  who?: string
}
/** 模型想用的一個工具。broken：參數讀不懂。 */
export interface Call { tool: string; input: Record<string, string>; broken?: boolean; at: number }
/** 問一次模型、和它接著做的那幾步。raw 已經拿掉工具的寫法。 */
export interface Round { raw: string; steps: AgentStep[] }
