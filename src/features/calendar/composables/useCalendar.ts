import { loadRepo } from '@/core/feature'
import { showToast } from '@/ui'
import { i18n } from '@/core/i18n'
import type { CalendarRepo } from '../data/repo'

export const loadCalendar = (): Promise<CalendarRepo> => loadRepo<CalendarRepo>('calendar')

/** 改資料；寫不進去時說一聲，回傳有沒有成功。 */
export async function change(run: (repo: CalendarRepo) => Promise<unknown>): Promise<boolean> {
  try {
    await run(await loadCalendar())
    return true
  } catch (err) {
    console.error('[calendar] write failed', err)
    showToast(i18n.global.t('calendar.saveFailed'), 'error')
    return false
  }
}
