// 自動備份的畫面狀態：開關、每個地方現在怎樣、立即備份、選資料夾。
import { onMounted, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { showToast } from '@/ui'
import { useRelativeTime } from '../composables/useRelativeTime'
import { allowFolder, chooseFolder, folderName, folderSupported, forgetFolder } from './auto/folder'
import { readGithub, writeGithub, type GithubSetting } from './auto/githubApi'
import { backUp, working } from './auto/run'
import { auto, marks } from './auto/state'
import { problemOf, type PlaceId } from './auto/types'

export function useAutoBackup() {
  const { t } = useI18n()
  const relative = useRelativeTime()
  const folder = ref('')
  const repo = ref(readGithub().repo)
  onMounted(async () => { folder.value = await folderName().catch(() => '') })
  const problemText = (err: unknown): string => t(`shell.backup.auto.problem.${problemOf(err)}`)

  /** 每個地方下面的一行：哪裡、上次什麼時候，或出了什麼問題。 */
  function status(id: PlaceId, where = ''): string {
    const mark = marks[id]
    const last = mark?.problem ? t(`shell.backup.auto.problem.${mark.problem}`)
      : mark?.at ? t('shell.backup.auto.last', { time: relative(mark.at) }) : t('shell.backup.auto.none')
    return where ? `${where}\n${last}` : last
  }

  async function now(): Promise<void> {
    if (!Object.values(auto.places).some(Boolean)) return showToast(t('shell.backup.auto.noPlace'), 'error')
    const outcome = Object.entries(await backUp({ force: true }).catch(() => ({ local: 'failed' }))) as [PlaceId, string | undefined][]
    const [bad] = outcome.filter(([, problem]) => problem)
    if (bad) showToast(t('shell.backup.auto.notice.failed', { place: t(`shell.backup.auto.place.${bad[0]}`), reason: t(`shell.backup.auto.problem.${bad[1]}`) }), 'error')
    else if (outcome.length) showToast(t('shell.backup.auto.done'))
  }
  async function useFolder(on: boolean): Promise<void> {
    if (!on) { auto.places.folder = false; return }
    try {
      if (!folder.value) folder.value = await chooseFolder()
      auto.places.folder = !!folder.value && await allowFolder()
      if (auto.places.folder) await now()
    } catch (err) { showToast(problemText(err), 'error') }
  }
  /** 換一個資料夾；之前那個裡面的備份留著。 */
  async function changeFolder(): Promise<void> {
    await forgetFolder()
    delete marks.folder
    folder.value = ''
    await useFolder(true)
  }
  return { auto, marks, working, folder, folderSupported: folderSupported(), repo, status, now, useFolder, changeFolder }
}

/** 連接或中斷 GitHub。中斷只刪掉這台裝置上的令牌，倉庫裡的備份不動。 */
export function connectGithub(setting: GithubSetting | undefined): void {
  if (setting?.repo !== readGithub().repo) delete marks.github
  writeGithub(setting)
  auto.places.github = !!setting
}
