// 所有的信，和信裡的人叫什麼名字。東西變了自己重讀。
import { computed, onUnmounted } from 'vue'
import { on } from '@/core/events'
import { useRepoQuery } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { callMe, listCharacters, meFor } from '@/core/identity'
import type { LettersRepo } from '../data/repo'
import type { Letter } from '../types'

export function useLetters() {
  const { t } = useI18n()
  const query = useRepoQuery('letters', async (r: LettersRepo) => {
    const [letters, cards, me] = await Promise.all([r.list(), listCharacters(), meFor({})])
    return { letters, cards, me: callMe(me) }
  })
  onUnmounted(on('letters:changed', () => { void query.refresh() }))
  const cards = computed(() => query.data.value?.cards ?? [])
  const nameOf = (id: string): string => (id === 'me' ? query.data.value?.me ?? '' : cards.value.find((c) => c.id === id)?.name ?? t('letters.gone'))
  /** 信封上的名字：寫給未來的自己時，收件人寫「未來的我」。 */
  const people = (x: Letter): { from: string; to: string } => ({ from: nameOf(x.from), to: x.from === 'me' && x.to === 'me' ? t('letters.future') : nameOf(x.to) })
  return { ...query, letters: computed(() => query.data.value?.letters ?? []), cards, nameOf, people }
}
