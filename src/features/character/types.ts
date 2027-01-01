export interface CharCard {
  id: string
  name: string
  seed: number
  /** 頭像圖片 ID；沒有時用 seed 的漸層。 */
  avatarId?: string
  tagline: string
  tags: string[]
  /** 完整設定：外貌、經歷、和你的關係。內容裡可以寫 {{char}}、{{user}}。 */
  description: string
  personality: string
  scenario: string
  greeting: string
  /** 其他開場白，開新對話時挑一句。 */
  greetings: string[]
  /** 說話方式的示例。 */
  examples: string
  /** 只給這張卡用的系統提示，和放在聊天記錄後面的最後指示。 */
  systemPrompt: string
  finalPrompt: string
  creator: string
  creatorNotes: string
  /** 收藏的排在最前面。 */
  pinned?: boolean
  /** 加進來的時間。 */
  at?: number
}
export type CardInput = Omit<CharCard, 'id'> & { id?: string }
