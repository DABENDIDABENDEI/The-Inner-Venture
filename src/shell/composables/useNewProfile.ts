import { useRouter } from 'vue-router'
import { createProfile, profiles } from '@/core/ai'
import { useI18n } from '@/core/i18n'

export function useNewProfile() {
  const router = useRouter()
  const { t } = useI18n()
  return () => {
    const p = createProfile(t('shell.api.newName', { n: profiles.length + 1 }))
    void router.push({ name: 'settings-api-edit', params: { id: p.id } })
  }
}
