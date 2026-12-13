// 設定頁的資料介面。API 設定之後由 core/ai 提供真的版本。
export interface ApiProfile {
  id: string
  name: string
  baseUrl: string
  model: string
  /** 綁定到哪些功能槽位 */
  slots: string[]
}

export interface SettingsRepo {
  listApiProfiles(): Promise<ApiProfile[]>
}
