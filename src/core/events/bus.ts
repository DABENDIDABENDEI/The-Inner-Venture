// 有型別的事件匯流排。事件名稱和內容型別由各模組透過 declaration merging 擴充 AppEvents。
export interface AppEvents {
  'app:ready': void
  /** 對話或訊息有變動，開著的畫面要重讀。 */
  'chat:changed': { chatId: string }
  /** 在對話裡拉黑或解除一位角色。 */
  'chat:blocked': { characterId: string; on: boolean }
  /** 發一則通知到短信。from 是功能 id（名稱和圖示照那個功能），app 是 baby机 自己。短信停用時不會送。 */
  'notice:new': { from: string; text: string }
  /** 短信有變動。id 是哪一段；沒有就是好幾段一起變。 */
  'sms:changed': { id?: string }
  /** 空間有新的動態、留言或喜歡。 */
  'space:changed': void
  /** 專注了一段時間。task 沒寫就是空的；at 是結束的時間。 */
  'pomodoro:finished': { task: string; minutes: number; at: number }
  'chat:reply-finished': { chatId: string; messageId: string }
  /** 發生了一件事，讓角色在聊天裡主動提起；要不要說由聊天照使用者的設定決定。about 是寫給角色看的一句話。sure：你正等著他反應，不受「多久說一次」限制。 */
  'companion:cue': { characterId: string; about: string; sure?: boolean }
}

type Handler<T> = (payload: T) => void

const handlers = new Map<string, Set<Handler<unknown>>>()

export function on<K extends keyof AppEvents>(name: K, handler: Handler<AppEvents[K]>): () => void {
  const set = handlers.get(name) ?? new Set()
  set.add(handler as Handler<unknown>)
  handlers.set(name, set)
  return () => set.delete(handler as Handler<unknown>)
}

export function emit<K extends keyof AppEvents>(name: K, payload: AppEvents[K]): void {
  handlers.get(name)?.forEach((h) => {
    try {
      h(payload)
    } catch (err) {
      console.error(`[events] ${String(name)} handler failed`, err)
    }
  })
}
