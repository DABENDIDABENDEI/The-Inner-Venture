// 手機裡每個 App 共用的：這是誰的手機、現在打開哪一筆、找到了什麼、把東西帶去聊天問他。
import { inject, provide, type InjectionKey, type Ref } from 'vue'
import type { CharacterSummary } from '@/core/identity'

export interface Peek {
  owner: Readonly<Ref<CharacterSummary | undefined>>
  /** 打開的那一筆；沒有就是清單。 */
  item: Readonly<Ref<string>>
  /** 你已經找到的。 */
  secrets: Readonly<Ref<string[]>>
  open(id: string): void
  /** 看到了什麼（他發現時會知道）。 */
  saw(what: string): void
  /** 找到藏起來的東西。title、text：第一次找到時顯示。 */
  find(secret: string, what: string): void
  /** 拿去聊天問他。what 給你看，text 給他看。 */
  ask(title: string, note: string | undefined, text: string): void
  /** 用他的手機發給 chatId。 */
  send(chatId: string, text: string): Promise<boolean>
}
const KEY: InjectionKey<Peek> = Symbol('peek')
export const providePeek = (peek: Peek): void => provide(KEY, peek)
export const usePeek = (): Peek => inject(KEY)!
