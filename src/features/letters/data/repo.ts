import type { Letter, NewLetter } from '../types'

/** 只管資料。什麼時候送到、他回什麼在 logic/。寫入後都會發 letters:changed。 */
export interface LettersRepo {
  /** 新寄的在前。寄件人或收件人的角色卡已經刪掉的也留著。 */
  list(): Promise<Letter[]>
  get(id: string): Promise<Letter | undefined>
  /** 寄出去，回傳那封信。 */
  send(letter: NewLetter): Promise<Letter>
  update(id: string, patch: Partial<Letter>): Promise<void>
  remove(id: string): Promise<void>
}
