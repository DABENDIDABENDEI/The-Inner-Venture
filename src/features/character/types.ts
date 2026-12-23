export interface CharCard {
  id: string
  name: string
  seed: number
  /** 頭像圖片 ID；沒有時用 seed 的漸層。 */
  avatarId?: string
  tagline: string
  tags: string[]
  personality: string
  scenario: string
  greeting: string
}
