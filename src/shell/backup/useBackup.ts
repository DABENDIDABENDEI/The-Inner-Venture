// 匯出：把設定存成一個檔案下載。匯入：讀檔、檢查、等使用者確認後整份換掉並重新載入。
import { ref, shallowRef } from 'vue'
import { useI18n } from '@/core/i18n'
import { allSettings, readSetting, replaceAllSettings, writeSetting } from '@/core/storage'
import { showToast } from '@/ui'
import { BackupError, backupFileName, buildBackup, parseBackup, restoreSettings, type BackupFile } from './backupFile'

export const lastBackup = ref<number>(readSetting('backup.last', 0))

export function useBackup() {
  const { t } = useI18n()
  const pending = shallowRef<BackupFile | null>(null)

  function exportFile(secrets: boolean): void {
    const file = buildBackup(allSettings(), secrets)
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = backupFileName()
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    lastBackup.value = file.createdAt
    writeSetting('backup.last', file.createdAt)
    showToast(t('shell.backup.exported'))
  }

  async function pick(f: File | undefined): Promise<void> {
    if (!f) return
    try {
      pending.value = parseBackup(await f.text())
    } catch (e) {
      showToast(t(e instanceof BackupError && e.code === 'newer' ? 'shell.backup.newer' : 'shell.backup.invalid'))
    }
  }

  function restore(): void {
    if (!pending.value) return
    replaceAllSettings(restoreSettings(allSettings(), pending.value))
    location.reload()
  }

  return { pending, exportFile, pick, restore }
}
