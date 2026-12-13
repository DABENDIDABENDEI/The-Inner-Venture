export interface ThemePack {
  id: string
  name: string
  line: string
  swatches: string[]
  state: 'using' | 'free' | 'soon'
}

export interface SoonItem {
  id: string
  name: string
  icon: string
  line: string
  wishes: number
  wished: boolean
}

export interface Featured {
  featureId: string
  line: string
}

export type StoreTab = 'apps' | 'packs' | 'soon'
