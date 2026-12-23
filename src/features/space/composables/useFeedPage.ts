// 空間首頁：動態（大家的）、廣場（路人）、我的。新到的先數著，點了才放進來。
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { listCharacters, setMe, type CharacterSummary, type Me } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import type { RowPerson } from '../components/PeopleRow.vue'
import { pinnedFirst } from '../logic/flow'
import { afterPublish, spaceRepo, waiting } from '../logic/life'
import { isMine, newsFor } from '../logic/news'
import type { PostContent, SpacePost } from '../types'
import type { Invite } from './useCompose'
import { useSeen } from './useSeen'
import { useSpace, type Space } from './useSpace'

type Tab = 'feed' | 'square' | 'me'
const TABS: Tab[] = ['feed', 'square', 'me']

function useTab() {
  const route = useRoute()
  const router = useRouter()
  return computed<Tab>({
    get: () => TABS.find((x) => x === route.query.tab) ?? 'feed',
    set: (tab) => { void router.replace({ query: { ...route.query, tab } }) },
  })
}

function usePeople(space: Space) {
  const { isNew } = useSeen()
  const cards = shallowRef<CharacterSummary[]>([])
  void listCharacters().then((list) => { cards.value = list }, () => {})
  const followed = computed(() => space.passers.value.filter((p) => p.followed))
  const people = computed<RowPerson[]>(() => [
    ...cards.value.map((c) => ({ who: c, by: { author: 'him' as const, characterId: c.id }, fresh: space.posts.value.some((p) => p.characterId === c.id && isNew(c.id, p.at)) })),
    ...followed.value.map((c) => ({ who: c, by: { author: 'passer' as const, passerId: c.id }, fresh: space.posts.value.some((p) => p.passerId === c.id && isNew(c.id, p.at)) })),
    // 有新動態的排前面，跟限時動態一樣。
  ].sort((a, b) => Number(b.fresh) - Number(a.fresh)))
  return { followed, people }
}

export function useFeedPage() {
  const { t } = useI18n()
  const space = useSpace()
  const { mark, isNew } = useSeen()
  const tab = useTab()
  const { followed, people } = usePeople(space)
  const meId = computed(() => space.home.value?.id ?? '')
  const mine = computed(() => pinnedFirst(space.posts.value.filter((p) => isMine(p, meId.value))))
  const all = computed(() => ({
    feed: space.posts.value.filter((p) => p.author === 'him' || isMine(p, meId.value) || followed.value.some((x) => x.id === p.passerId)),
    square: space.posts.value.filter((p) => p.author === 'passer'),
    me: mine.value,
  }))
  // 自己發的馬上看得到，別人的等你點「n 則新動態」。
  const upTo = ref(Date.now())
  const show = (): void => { upTo.value = Date.now() }
  const settled = (p: SpacePost): boolean => p.author === 'me' || !p.at || p.at <= upTo.value
  const topic = ref('')
  const listed = computed(() => all.value[tab.value].filter(settled))
  const shown = computed(() => (tab.value === 'square' && topic.value ? listed.value.filter((p) => p.topic === topic.value) : listed.value))
  const topics = computed(() => [...new Set(all.value.square.filter(settled).flatMap((p) => p.topic ?? []))].slice(0, 8))
  const fresh = computed(() => all.value[tab.value].length - listed.value.length)
  watch(tab, () => { show(); topic.value = '' })

  const unseen = (x: Tab): number => (x === 'me' || x === tab.value ? 0 : all.value[x].filter((p) => p.author !== 'me' && isNew(x, p.at)).length)
  const tabs = computed(() => TABS.map((id) => ({ id, label: t(`space.tabs.${id}`), count: unseen(id) })))
  watch([tab, listed], () => { if (tab.value !== 'me' && listed.value.some((p) => isNew(tab.value, p.at))) mark(tab.value) }, { immediate: true })
  return { space, tab, tabs, mine, shown, fresh, show, topic, topics, people, coming: computed(() => waiting(space.all.value, space.now.value)), meId }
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
      if (tab.value === 'square') tab.value = 'feed'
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
