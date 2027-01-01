// 今天的計劃：從日曆讀，選一件來專注，做完直接打勾。日曆沒開就什麼都沒有。
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { on } from '@/core/events'
import { isUsable, loadRepo } from '@/core/feature'
import { i18n } from '@/core/i18n'
import { showToast, useKept } from '@/ui'
import { options } from '../logic/options'
import { dayOf } from '../logic/records'
import type { Plan } from '../types'

interface CalendarShape {
  getDayPlan(ownerId: string, date: string): Promise<{ tasks: Plan[] }>
  toggleTask(id: string, date?: string): Promise<void>
}
const calendar = (): Promise<CalendarShape> => loadRepo<CalendarShape>('calendar')
const today = (): string => dayOf(Date.now())

export const linkTo = (plan?: Plan): void => {
  options.value = { ...options.value, task: plan?.name ?? options.value.task, plan: plan && { id: plan.id, date: today() } }
}

export function usePlans() {
  const plans = shallowRef<Plan[]>([])
  const { query } = useRoute()
  /** 從日曆帶著計劃進來只用一次，返回時不再蓋掉後來改的。 */
  const taken = useKept('plan', '')

  async function read(): Promise<void> {
    if (!isUsable('calendar')) return
    try { plans.value = (await (await calendar()).getDayPlan('me', today())).tasks } catch (err) { console.warn('[pomodoro] plans failed', err) }
  }
  async function open(): Promise<void> {
    await read()
    const asked = typeof query.plan === 'string' ? query.plan : ''
    if (!asked || taken.value === asked) return
    taken.value = asked
    const plan = plans.value.find((p) => p.id === asked)
    if (plan) linkTo(plan)
  }
  const todo = computed(() => plans.value.filter((p) => !p.done))
  const linked = computed(() => {
    const { plan } = options.value
    return plan?.date === today() ? plans.value.find((p) => p.id === plan.id) : undefined
  })
  async function tick(): Promise<void> {
    if (!linked.value) return
    try { await (await calendar()).toggleTask(linked.value.id, today()) } catch (err) {
      console.warn('[pomodoro] plan not changed', err)
      showToast(i18n.global.t('pomodoro.saveFailed'), 'error')
    }
  }
  const off = on('calendar:changed', () => { void read() })
  onMounted(open)
  onBeforeUnmount(off)
  return { plans, todo, linked, tick }
}
