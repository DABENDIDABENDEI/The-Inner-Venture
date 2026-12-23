// 有型別的事件匯流排。事件名稱和內容型別由各模組透過 declaration merging 擴充 AppEvents。
export interface AppEvents {
  'app:ready': void
  /** 對話或訊息有變動，開著的畫面要重讀。 */
  'chat:changed': { chatId: string }
  /** 空間有新的動態、留言或喜歡。 */
  'space:changed': void
  'chat:reply-finished': { chatId: string; messageId: string }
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
