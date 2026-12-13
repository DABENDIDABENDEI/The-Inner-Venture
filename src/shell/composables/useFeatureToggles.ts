// 功能頁：每個功能的開關、依賴說明、功能之間的連結開關。
import { computed } from 'vue'
import { installed, isEnabled, setEnabled, missingRequirements, isLinkOn, setLinkOn, getFeature } from '@/core/feature'
import { useI18n } from '@/core/i18n'

export function useFeatureToggles() {
  const { t } = useI18n()
  const nameOf = (id: string): string => t(getFeature(id)?.name ?? id)

  const rows = computed(() => installed.value.map((f) => ({
    id: f.id,
    name: t(f.name),
    icon: f.icon,
    hint: missingRequirements(f.id).length
      ? t('common.requiresMissing', { deps: missingRequirements(f.id).map(nameOf).join('、') })
      : (f.requires?.length ? t('shell.features.requires', { deps: f.requires.map(nameOf).join('、') }) : ''),
    links: (f.links ?? []).map((l) => ({ id: l.id, label: t(l.label) })),
  })))

  const featureModel = (id: string) => computed({ get: () => isEnabled(id), set: (v: boolean) => setEnabled(id, v) })
  const linkModel = (featureId: string, linkId: string) => computed({
    get: () => isLinkOn(featureId, linkId),
    set: (v: boolean) => setLinkOn(featureId, linkId, v),
  })
  return { rows, featureModel, linkModel }
}
