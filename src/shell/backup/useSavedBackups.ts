// 各個地方現有的自動備份：一個地方讀不到時，其他的照樣列出來。
import { ref, shallowRef } from 'vue'
import { folderName } from './auto/folder'
import { readGithub } from './auto/githubApi'
import { PLACES } from './auto/run'
import { newestFirst, problemOf, type PlaceId, type PlaceProblem, type Saved } from './auto/types'

/** 設定好的地方才問；停用中的也列，之前的備份還在。 */
async function ready(): Promise<PlaceId[]> {
  const folder = await folderName().catch(() => '')
  return ['local', ...(folder ? ['folder' as const] : []), ...(readGithub().token ? ['github' as const] : [])]
}

export function useSavedBackups() {
  const list = shallowRef<Saved[]>([])
  const problems = shallowRef<{ place: PlaceId; problem: PlaceProblem }[]>([])
  const loading = ref(false)
  let turn = 0

  async function load(): Promise<void> {
    const mine = ++turn
    loading.value = true
    const found: Saved[] = []
    const failed: typeof problems.value = []
    await Promise.all((await ready()).map((place) => PLACES[place].list().then((x) => { found.push(...x) }, (err) => { failed.push({ place, problem: problemOf(err) }) })))
    if (mine !== turn) return
    list.value = newestFirst(found)
    problems.value = failed
    loading.value = false
  }
  async function remove(one: Saved): Promise<PlaceProblem | undefined> {
    try {
      await PLACES[one.place].remove(one.id)
      list.value = list.value.filter((x) => x.place !== one.place || x.id !== one.id)
      return undefined
    } catch (err) { return problemOf(err) }
  }
  return { list, problems, loading, load, remove }
}
