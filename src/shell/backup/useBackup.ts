// 匯出：內容、圖片和設定存成一個檔案下載。
// 還原：讀檔、給使用者看裡面有什麼、選好要換哪些，換完重新載入；換之前留一份現在的，可以退回。
import { onMounted, reactive, ref, shallowRef } from 'vue'
import { useI18n } from '@/core/i18n'
import { platform } from '@/core/platform'
import { dropUndo, readSetting, replaceAllSettings, rollBack, undoAt, writeSetting } from '@/core/storage'
import { showToast } from '@/ui'
import { PLACES } from './auto/run'
import { PlaceError, problemOf, type Saved } from './auto/types'
import { BackupError, backupFileName } from './backupFile'
import { currentCounts, currentImages, openBackup, packBackup, type Counts, type OpenBackup } from './content'
import { itemOf } from './summary'

export const SETTINGS = 'settings'
export const lastBackup = ref<number>(readSetting('backup.last', 0))
const KEEP = 7 * 24 * 60 * 60_000

/** 退回用的那一份留 7 天，過了就清掉，不佔空間。 */
export async function tidyUndo(now = Date.now()): Promise<number> {
  const at = await undoAt()
  if (!at || now - at < KEEP) return at
  await dropUndo()
  return 0
}

type Busy = '' | 'pack' | 'read' | 'restore'
/** 一次只做一件事；出錯時說清楚原因。不管哪一種錯，現在的資料都沒有動到。 */
function useBusy() {
  const { t } = useI18n()
  const busy = ref<Busy>('')
  async function during(what: Busy, fallback: string, run: () => Promise<void>): Promise<void> {
    if (busy.value) return
    busy.value = what
    try { await run() } catch (err) {
      console.warn('[backup]', err)
      const full = err instanceof DOMException && err.name === 'QuotaExceededError'
      const why = err instanceof BackupError ? err.code : err instanceof PlaceError ? `auto.problem.${err.code}` : full ? 'full' : fallback
      showToast(t(`shell.backup.${why}`), 'error')
    } finally { busy.value = '' }
  }
  return { busy, during }
}

export function useBackup() {
  const { t } = useI18n()
  const { busy, during } = useBusy()
  const counts = shallowRef<Counts>({})
  const images = shallowRef({ n: 0, bytes: 0 })
  const undo = ref(0)
  const pending = shallowRef<OpenBackup | null>(null)
  const progress = reactive({ n: 0, all: 0 })

  async function look(): Promise<void> {
    counts.value = await currentCounts()
    images.value = await currentImages()
    undo.value = await tidyUndo()
  }
  onMounted(() => { void look().catch((err) => console.warn('[backup] look failed', err)) })

  const exportFile = (options: { secrets: boolean; images: boolean }): Promise<void> => during('pack', 'exportFailed', async () => {
    Object.assign(progress, { n: 0, all: 0 })
    const now = Date.now()
    const file = await packBackup({ ...options, step: (n, all) => Object.assign(progress, { n, all }) }, now)
    platform.saveFile(backupFileName(new Date(now)), file)
    lastBackup.value = now
    writeSetting('backup.last', now)
    showToast(t('shell.backup.exported'))
  })
  const pick = (file: File | undefined): Promise<void> => during('read', 'invalid', async () => {
    if (file) pending.value = await openBackup(file)
  })
  /** 從自動備份裡選了一份。 */
  const openSaved = ({ place, id }: Saved): Promise<void> => during('read', 'invalid', async () => {
    const file = await PLACES[place].open(id).catch((err) => { throw new PlaceError(problemOf(err)) })
    pending.value = await openBackup(file)
  })
  const restore = (picked: ReadonlySet<string>): Promise<void> => during('restore', 'failed', async () => {
    await pending.value?.restore({ settings: picked.has(SETTINGS), table: (key) => picked.has(itemOf(key)) })
    location.reload()
  })
  const goBack = (): Promise<void> => during('restore', 'failed', async () => {
    replaceAllSettings(await rollBack())
    location.reload()
  })
  const forget = (): Promise<void> => during('restore', 'failed', async () => {
    await dropUndo()
    undo.value = 0
    showToast(t('shell.backup.dropped'))
  })
  return { counts, images, undo, pending, busy, progress, exportFile, pick, openSaved, restore, goBack, forget }
}
