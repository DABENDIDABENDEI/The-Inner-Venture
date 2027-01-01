// 有型別的事件匯流排。事件名稱和內容型別由各模組透過 declaration merging 擴充 AppEvents。
import type { CardRef, ShareCard, TalkEvent } from '@/core/feature'

export interface AppEvents {
  'app:ready': void
  /** 對話或訊息有變動，開著的畫面要重讀。 */
  'chat:changed': { chatId: string }
  /** 在對話裡拉黑或解除一位角色。 */
  'chat:blocked': { characterId: string; on: boolean }
  /** 發一則通知到短信。from 是功能 id（名稱和圖示照那個功能），app 是 baby机 自己。短信停用時不會送。 */
  'notice:new': { from: string; text: string }
  /** 在對話裡寫一行發生了什麼（收下了禮物、領了紅包）。ask：寫完請他回話。聊天停用時什麼都不做。 */
  'chat:event': { chatId: string; event: TalkEvent; ask?: boolean }
  /** 有自己畫的卡片（ShareCard.view）的訊息被刪掉或重新生成了，那個功能要把還沒完成的收回。 */
  'chat:dropped': { refs: CardRef[] }
  /** 短信有變動。id 是哪一段；沒有就是好幾段一起變。 */
  'sms:changed': { id?: string }
  /** 空間有新的動態、留言或喜歡。 */
  'space:changed': void
  /** 專注了一段時間。task 沒寫就是空的；at 是結束的時間；plan 是日曆裡哪一件計劃。 */
  'pomodoro:finished': { task: string; minutes: number; at: number; plan?: string }
  'chat:reply-finished': { chatId: string; messageId: string }
  /** 他把一樣東西拿來給你（寫好的日記、一封信）：在聊天裡說 text 這句話，附上卡片。沒聊過、被拉黑或聊天停用時，改用 notice 通知。 */
  'companion:tell': { characterId: string; text: string; share?: ShareCard; notice: { from: string; text: string } }
  /** 下完一局棋或玩完一局遊戲。id 是那一局；won 沒寫就是平手或沒有輸贏。 */
  'games:finished': { id: string; game: string; characterId?: string; won?: boolean }
  /** 日曆的計劃有變動。 */
  'calendar:changed': void
  /** 完成了一個計劃。id 加日期就是哪一次；取消完成不會發。by：不是你自己打勾，是聊天時角色幫你標的。 */
  'calendar:task-done': { id: string; date: string; name: string; by?: string }
  /** 你寫好一篇交換日記。 */
  'diary:written': { id: string }
  /** 錢包有變動：帳單、紅包、轉帳、禮物。 */
  'wallet:changed': void
  /** 交換日記有變動。 */
  'diary:changed': void
  /** 信件有變動。 */
  'letters:changed': void
  /** 發生了一件事，讓角色在聊天裡主動提起；要不要說由聊天照使用者的設定決定。about 是寫給角色看的一句話。sure：你正等著他反應，不受「多久說一次」限制。topic：屬於哪一項「AI 可取得的資訊」（功能/id），使用者關掉那一項時就不說。chatId：在這個群裡說，由其他成員接話。 */
  'companion:cue': { characterId: string; chatId?: string; about: string; sure?: boolean; topic?: string }
  /** 今天是和這位角色認識的紀念日，n 是第幾天。一天只發一次。 */
  'companion:day': { characterId: string; n: number }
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
