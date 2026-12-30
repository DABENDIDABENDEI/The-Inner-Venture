// 美化包的窗口：外殼把現在有的美化包登記進來；應用商城和聊天裡的角色從這裡看有哪些、用在哪裡、換一套，不用依賴外殼。
import { shallowRef, type Component } from 'vue'

/** 可以各換各的地方：桌面（含鎖屏）、聊天、其他 App。 */
export type LookPlace = 'home' | 'chat' | 'apps'
export const LOOK_PLACES: LookPlace[] = ['home', 'chat', 'apps']
/** mine：使用者自己做的。 */
export interface Look { id: string; name: string; mine: boolean }

export interface LookShelf {
  list: () => Look[]
  at: (place: LookPlace) => string
  use: (id: string, places: LookPlace[]) => void
  /** 一支小手機的示意圖，收 place 和 pack（美化包的 id）。 */
  preview: Component
  /** 三支小手機疊在一起的展示圖，收 pack。 */
  stage: Component
}
export const lookShelf = shallowRef<LookShelf>()
