// 一本日記：書、每一頁、他是誰、他怎麼叫你。東西變了自己重讀。
import { computed, onUnmounted } from 'vue'
import { on } from '@/core/events'
import { useRepoQuery } from '@/core/feature'
import { callMe, listCharacters, meFor } from '@/core/identity'
import type { DiaryRepo } from '../data/repo'

export function useBook(id: string) {
  const query = useRepoQuery('diary', async (r: DiaryRepo) => {
    const [book, pages, cards, me] = await Promise.all([r.book(id), r.pages(id), listCharacters(), meFor({ characterId: id })])
    return { book, pages, him: cards.find((c) => c.id === id), user: callMe(me) }
  })
  onUnmounted(on('diary:changed', () => { void query.refresh() }))
  const book = computed(() => query.data.value?.book)
  const pages = computed(() => query.data.value?.pages ?? [])
  return {
    ...query, book, pages,
    name: computed(() => query.data.value?.him?.name ?? ''), user: computed(() => query.data.value?.user ?? ''),
    /** 寫好了、還沒交給他的。 */
    fresh: computed(() => pages.value.filter((p) => p.by === 'me' && !p.given)),
  }
}
