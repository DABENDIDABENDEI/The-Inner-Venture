// 空間首頁的三個分頁、新動態的提示，和發動態。
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { listCharacters, setMe, type CharacterSummary, type Me } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { RowPerson } from '../components/PeopleRow.vue'
import { pinnedFirst } from '../logic/flow'
import { afterPublish, spaceRepo, waiting } from '../logic/life'
import { isMine, newsFor } from '../logic/news'
import type { PostContent } from '../types'
import type { Invite } from './useCompose'
import { useSeen } from './useSeen'
import { useSpace } from './useSpace'

type Tab = 'me' | 'him' | 'passer'
const TABS: Tab[] = ['me', 'him', 'passer']

function useTab() {
  const route = useRoute()
  const router = useRouter()
  return computed<Tab>({
    get: () => TABS.find((x) => x === route.query.tab) ?? 'me',
    set: (tab) => { void router.replace({ query: { ...route.query, tab } }) },
  })
}

export function useFeedPage() {
  const { t } = useI18n()
  const space = useSpace()
  const { mark, isNew } = useSeen()
  const tab = useTab()
  const cards = shallowRef<CharacterSummary[]>([])
  void listCharacters().then((list) => { cards.value = list }, () => {})
  const meId = computed(() => space.home.value?.id ?? '')
  const mine = computed(() => pinnedFirst(space.posts.value.filter((p) => isMine(p, meId.value))))
  const followed = computed(() => space.passers.value.filter((p) => p.followed))
  const lists = computed(() => ({
    me: mine.value,
    him: space.posts.value.filter((p) => p.author === 'him' || (p.author === 'passer' && followed.value.some((x) => x.id === p.passerId))),
    passer: space.posts.value.filter((p) => p.author === 'passer'),
  }))
  const fresh = (x: Tab): number => (x === 'me' || x === tab.value ? 0 : lists.value[x].filter((p) => isNew(x, p.at)).length)
  const tabs = computed(() => TABS.map((id) => ({ id, label: t(`space.tabs.${id}`), count: fresh(id) })))
  // 看著的分頁裡來了新的，就算看過了。
  watch([tab, lists], () => { if (tab.value !== 'me' && lists.value[tab.value].some((p) => isNew(tab.value, p.at))) mark(tab.value) }, { immediate: true })

  const people = computed<RowPerson[]>(() => [
    ...cards.value.map((c) => ({ who: c, by: { author: 'him' as const, characterId: c.id }, fresh: space.posts.value.some((p) => p.characterId === c.id && isNew(c.id, p.at)) })),
    ...followed.value.map((c) => ({ who: c, by: { author: 'passer' as const, passerId: c.id }, fresh: space.posts.value.some((p) => p.passerId === c.id && isNew(c.id, p.at)) })),
  ])
  return { space, tab, tabs, mine, shown: computed(() => lists.value[tab.value]), people, coming: computed(() => waiting(space.all.value, space.now.value)), meId }
}
export type FeedPage = ReturnType<typeof useFeedPage>

/** 動靜：打開時記下哪些是新的，然後就算看過了。 */
export function useNews({ space, meId }: FeedPage) {
  const { mark, isNew } = useSeen()
  const open = ref(false)
  const news = computed(() => newsFor(space.posts.value, meId.value))
  const key = computed(() => `news.${meId.value}`)
  const unread = computed(() => news.value.filter((n) => isNew(key.value, n.comment.at)))
  const fresh = shallowRef(new Set<string>())
  watch(open, (on) => {
    if (!on) return
    fresh.value = new Set(unread.value.map((n) => n.comment.id))
    mark(key.value)
  })
  return { open, news, unread, fresh }
}

export function usePublish({ space, meId, tab }: FeedPage) {
  const { t } = useI18n()
  const composing = ref(false)
  async function publish(content: PostContent, { asks, passers }: Invite, saved: () => void): Promise<void> {
    try {
      const [id] = await (await spaceRepo()).add([{ author: 'me', personaId: meId.value || undefined, asks, ...content }])
      saved()
      composing.value = false
      tab.value = 'me'
      showToast(t(asks.length || passers ? 'space.published' : 'space.publishedQuiet'))
      void afterPublish(id, asks, passers)
    } catch (err) {
      console.warn('[space] publish failed', err)
      showToast(t('common.error'), 'error')
    }
  }
  /** 換成另一個你：主頁、之後的動態和留言都是那個你的。已經開始的聊天不受影響。 */
  async function become(next: Me): Promise<void> {
    await setMe(next.id)
    await space.refresh()
    showToast(t('space.switched', { name: next.name }))
  }
  return { composing, publish, become }
}
