// 週期面板：平均天數、記錄和設定。改設定會馬上重新推算。
import { computed, shallowRef, watch, type Ref } from 'vue'
import type { CycleSetting } from '../logic/cycle'
import type { CycleReport } from '../types'
import { change, loadCalendar } from './useCalendar'

export function useCycle(open: Ref<boolean>, changed: () => void) {
  const report = shallowRef<CycleReport>()
  const load = async (): Promise<void> => { report.value = await (await loadCalendar()).cycle() }
  watch(open, (on) => { if (on) void load() }, { immediate: true })

  async function patch(next: Partial<CycleSetting>): Promise<void> {
    if (!report.value) return
    const { setting, cycle, length } = report.value
    // 改成手動時，從目前推算用的天數開始調。
    const base = setting.auto && next.auto === false ? { ...setting, cycle, length } : setting
    if (await change((repo) => repo.setCycle({ ...base, ...next }))) await load()
    changed()
  }
  const remind = computed({ get: () => report.value?.setting.remind ?? 0, set: (v) => void patch({ remind: v }) })
  const auto = computed({ get: () => report.value?.setting.auto ?? true, set: (v) => void patch({ auto: v }) })
  const cycle = computed({ get: () => report.value?.cycle ?? 28, set: (v) => void patch({ cycle: v }) })
  const length = computed({ get: () => report.value?.length ?? 5, set: (v) => void patch({ length: v }) })
  return { report, auto, cycle, length, remind }
}
