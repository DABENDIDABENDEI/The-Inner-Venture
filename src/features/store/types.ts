export interface SoonItem {
  id: string
  icon: string
  wished: boolean
}

export interface Featured {
  featureId: string
}

export type StoreTab = 'apps' | 'packs' | 'soon'
