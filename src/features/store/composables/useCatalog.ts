// 商城的「應用」清單：從外殼的功能註冊表讀，不 import 其他功能。
import { computed } from 'vue'
import { getFeature, installed, isEnabled, missingRequirements, setEnabled } from '@/core/feature'
import { useI18n } from '@/core/i18n'

export interface CatalogApp {
  id: string
  name: string
  icon: string
  blurb: string
  on: boolean
  screens: number
  widgets: number
  needs: string[]
}

export function useCatalog() {
  const { t, te } = useI18n()
  const blurbOf = (id: string): string => (te(`store.blurbs.${id}`) ? t(`store.blurbs.${id}`) : t('store.blurbs.default'))
  const nameOf = (id: string): string => t(getFeature(id)?.name ?? id)

  const toApp = (id: string): CatalogApp | undefined => {
    const f = getFeature(id)
    if (!f) return undefined
    return {
      id, name: t(f.name), icon: f.icon, blurb: blurbOf(id), on: isEnabled(id),
      screens: Object.keys(f.screens ?? {}).length, widgets: (f.widgets ?? []).length,
      needs: missingRequirements(id).map(nameOf),
    }
  }
  const apps = computed(() => installed.value.filter((f) => f.id !== 'store').map((f) => toApp(f.id)!))
  const setOn = (id: string, on: boolean): void => { if (id !== 'store') setEnabled(id, on) }
  return { apps, toApp, setOn }
}
