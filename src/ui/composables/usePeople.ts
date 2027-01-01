// 找人：搜尋、標籤、排序。角色卡、我的身分、角色手機和每個選人的抽屜共用。
import { computed, reactive, ref, watch } from 'vue'
import { countTags, findPeople, PINNED, UNTAGGED, type PeopleSort, type Person } from '@/core/identity'
import { readSetting, writeSetting } from '@/core/storage'
import { useKept } from './usePages'

/** 人不多的時候，抽屜裡不用出現搜尋。 */
export const FEW = 4
export interface TagChip { id: string; tag?: string; n: number }

/** page：給某個畫面用。排序會記住，返回時搜尋的字也還在；不給就是抽屜，最近聊天的在前。 */
export function usePeople<T extends Person>(people: () => T[], page?: string) {
  const query = page ? useKept('find', '') : ref('')
  const tag = page ? useKept('tag', '') : ref('')
  const sort = ref<PeopleSort>(page ? readSetting<PeopleSort>(`${page}.sort`, 'recent') : 'recent')
  watch(sort, (v) => { if (page) writeSetting(`${page}.sort`, v) })
  const chips = computed<TagChip[]>(() => {
    const all = people()
    const tags = countTags(all)
    const pinned = all.filter((p) => p.pinned).length
    if (!tags.length && !pinned) return []
    const bare = all.filter((p) => !p.tags?.length).length
    return [
      { id: '', n: all.length },
      ...(pinned ? [{ id: PINNED, n: pinned }] : []),
      ...tags.map((x) => ({ id: x.tag, ...x })),
      ...(bare && tags.length ? [{ id: UNTAGGED, n: bare }] : []),
    ]
  })
  /** 選著的標籤如果被刪光了，就當沒選。 */
  const on = computed(() => (chips.value.some((c) => c.id === tag.value) ? tag.value : ''))
  const shown = computed(() => findPeople(people(), { query: query.value, tag: on.value, sort: sort.value }))
  const total = computed(() => people().length)
  function clear(): void { query.value = ''; tag.value = '' }
  return reactive({ query, tag, on, sort, chips, shown, total, clear })
}
/** 給畫面用的部分。 */
export type PeopleFind = Pick<ReturnType<typeof usePeople>, 'query' | 'tag' | 'on' | 'sort' | 'chips' | 'total' | 'clear'> & { shown: Person[] }
