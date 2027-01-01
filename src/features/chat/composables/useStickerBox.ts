// 管理表情包：看的是哪一組、加圖、取名、搬移、刪除。
import { computed, onMounted, ref, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n, joined } from '@/core/i18n'
import { newId } from '@/core/storage'
import { showToast } from '@/ui'
import { addPack, BUILT_IN, changePack, loadPacks, MINE, moveSticker, packs, removePack, type Sticker, type StickerPack } from '../data/stickers'
import { fromFiles, fromList, nameByAi, readList, type Added } from '../logic/stickerImport'

type Act = (run: () => Promise<unknown>) => Promise<boolean>
/** 加圖和取名，都要等一陣子。 */
function useAdds(pack: Ref<StickerPack | undefined>, picked: Ref<string>, act: Act) {
  const { t } = useI18n()
  /** 正在做的事，寫成一行。 */
  const busy = ref('')
  const unnamed = computed(() => pack.value?.items.filter((x) => !x.name) ?? [])
  /** 一次做一件，做的時候顯示進度。 */
  async function work(run: () => Promise<string>): Promise<void> {
    if (busy.value) return
    busy.value = t('common.loading')
    await act(async () => { const said = await run(); if (said) showToast(said) })
    busy.value = ''
  }
  const step = (key: string) => (n: number, all: number): void => { busy.value = t(`chat.sticker.${key}`, { n, all }) }
  /** 選到內建那組時，加進「我的表情」。 */
  async function put({ items, release }: Added): Promise<void> {
    if (pack.value!.id === BUILT_IN) picked.value = MINE
    await changePack(picked.value, (p) => { p.items.push(...items.filter((x) => !x.imageId || !p.items.some((y) => y.imageId === x.imageId))) })
    release()
  }
  const report = (lines: [string, number][]): string => joined(lines.filter(([, n]) => n).map(([key, n]) => t(`chat.sticker.${key}`, { n })), 'comma')

  const upload = (files: File[]): Promise<void> => work(async () => {
    const got = await fromFiles(files, step('importing'))
    await put(got)
    return report([['added', got.items.length], ['failed', got.failed]])
  })
  const importList = (text: string): Promise<void> => work(async () => {
    const rows = readList(text)
    if (!rows.length) return t('chat.sticker.importNone')
    const got = await fromList(rows, step('importing'))
    await put(got)
    return report([['added', got.items.length], ['linked', got.linked]])
  })
  const autoName = (): Promise<void> => work(async () => {
    const id = pack.value!.id
    let done = 0
    await nameByAi(unnamed.value.filter((x) => x.imageId), async (names) => {
      done += names.size
      await changePack(id, (p) => { for (const x of p.items) x.name ||= names.get(x.id) ?? '' })
    }, step('busy'))
    return t('chat.sticker.named', { n: done })
  })
  return { busy, unnamed, upload, importList, autoName }
}

export function useStickerBox() {
  const { t } = useI18n()
  const picked = ref(String(useRoute().query.pack ?? MINE))
  const pack = computed(() => packs.value.find((p) => p.id === picked.value) ?? packs.value[0])
  const loading = ref(true)
  const error = ref<unknown>(null)

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try { await loadPacks() } catch (err) { error.value = err } finally { loading.value = false }
  }
  onMounted(load)
  const act: Act = async (run) => {
    try { await run(); return true } catch { showToast(t('common.error'), 'error'); return false }
  }
  const change = (run: (p: StickerPack) => void): Promise<boolean> => act(() => changePack(pack.value!.id, run))
  const adds = useAdds(pack, picked, act)
  async function create(name: string): Promise<void> {
    const id = newId()
    if (await act(() => addPack({ id, name, ai: true, items: [] }))) picked.value = id
  }
  const drop = async (): Promise<void> => { if (await act(() => removePack(pack.value!.id))) picked.value = MINE }
  /** 改名稱，也可能換到另一組。 */
  async function save(x: Sticker, name: string, to: string): Promise<void> {
    await change((p) => { const mine = p.items.find((y) => y.id === x.id); if (mine) mine.name = name })
    if (to !== pack.value!.id) await act(() => moveSticker(pack.value!.id, to, x.id))
  }
  const remove = (x: Sticker): Promise<boolean> => change((p) => { p.items = p.items.filter((y) => y.id !== x.id) })
  return { packs, pack, picked, loading, error, load, change, ...adds, create, drop, save, remove }
}
