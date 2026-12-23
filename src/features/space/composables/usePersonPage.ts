// 別人的主頁：角色（?c=）或路人（?p=）。
import { computed, onUnmounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { listCharacters, type CharacterSummary } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { askPost, busy, spaceRepo } from '../logic/life'
import { hashOf, toneOf } from '../logic/look'
import { between } from '../logic/news'
import type { Someone, SpacePerson } from '../types'
import { useSeen } from './useSeen'
import { useSpace } from './useSpace'

export function usePersonPage() {
  const { t } = useI18n()
  const { query } = useRoute()
  const characterId = query.c ? String(query.c) : undefined
  const passerId = query.p ? String(query.p) : undefined
  const id = characterId ?? passerId ?? ''
  const by: Someone = characterId ? { author: 'him', characterId } : { author: 'passer', passerId }
  const space = useSpace()
  const { mark } = useSeen()
  mark(id)
  onUnmounted(() => mark(id))

  const cards = shallowRef<CharacterSummary[]>()
  void listCharacters().then((list) => { cards.value = list }, () => { cards.value = [] })
  const passer = computed(() => space.passers.value.find((p) => p.id === passerId))
  const who = computed<SpacePerson | undefined>(() => (characterId ? cards.value?.find((c) => c.id === characterId) : passer.value))
  const isHim = (x: { characterId?: string; passerId?: string }): boolean => (characterId ? x.characterId === characterId : !!passerId && x.passerId === passerId)
  const posts = computed(() => space.posts.value.filter(isHim))
  const talks = computed(() => between(space.posts.value, space.home.value?.id ?? '', isHim))
  const stats = computed(() => [
    { id: 'posts', n: posts.value.length, label: t('space.posts') },
    { id: 'likes', n: posts.value.reduce((n, p) => n + p.likes, 0), label: t('space.likes') },
    { id: 'came', n: (space.home.value?.visits ?? []).filter((v) => isHim(v) && v.at <= space.now.value).length, label: t('space.person.came') },
  ])
  const cover = toneOf(hashOf(id))
  const busyPosting = computed(() => busy.posting === characterId)
  async function urge(): Promise<void> {
    try {
      await askPost(id)
      showToast(t('space.person.posted', { name: who.value?.name }))
    } catch (err) {
      console.warn('[space] ask post failed', err)
      showToast(t('space.noReply'), 'error')
    }
  }
  const follow = async (on: boolean): Promise<void> => { await (await spaceRepo()).follow(id, on).catch(() => showToast(t('common.error'), 'error')) }
  const blocking = ref(false)
  return { space, id, characterId, by, cards, passer, who, posts, talks, stats, cover, busyPosting, urge, follow, blocking }
}
