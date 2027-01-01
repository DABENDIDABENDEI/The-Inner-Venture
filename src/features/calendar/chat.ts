// 日曆讓角色知道的事，和他能幫你記的：計劃、經期、心情。每一項都把現在記了什麼告訴他，他才不會重複問、重複記。
import { loadRepo, type ChatExtension } from '@/core/feature'
import { i18n, joined } from '@/core/i18n'
import type { CalendarRepo } from './data/repo'
import { dateInvite, nextDate } from './invite'
import { bodyText } from './logic/bodyText'
import { todayKey, toKey, toNum } from './logic/dates'
import { editCycle, editMood, editPlans } from './logic/edits'
import { festivalsOn } from './logic/festivals'
import { hoursOf } from './logic/hours'

const t = (key: string, args: Record<string, unknown> = {}): string => i18n.global.t(`calendar.${key}`, args)
const repo = (): Promise<CalendarRepo> => loadRepo<CalendarRepo>('calendar')
/** 快到了才說：預測日前幾天。 */
const SOON = 3

/** 今天和接下來三天的節日。 */
function festivalText(): string {
  const today = toNum(todayKey())
  const near = Array.from({ length: SOON + 1 }, (_, n) => festivalsOn(today + n).map((f) => {
    const name = t(`festivals.${f}`)
    return n ? t('links.festivalSoon', { n, name }) : t('links.festivalToday', { name })
  })).flat()
  return near.join('，')
}
async function bodyLine(): Promise<string> {
  const { body } = await (await repo()).getDayPlan('me', todayKey())
  return body ? t('links.bodyText', { list: bodyText(body, 'comma') }) : ''
}
async function cycleText(): Promise<string> {
  const { status } = await (await repo()).cycle()
  if (status.kind === 'on') return t('links.periodText', { n: status.day })
  if (status.kind === 'late') return t('links.periodLate', { n: status.days })
  if (status.kind !== 'next' || status.left > SOON) return ''
  return status.left ? t('links.periodSoon', { n: status.left }) : t('links.periodToday')
}

/** 給角色看的計劃：前幾天沒做完的，到接下來一個月的。別的角色加的不說；群聊時 charName 是好幾位。 */
const AGO = 3
const AHEAD = 30
const MOST = 12
/** 每件計劃下面的留言，帶最後幾句。 */
const TALK = 4
async function planState(charName: string): Promise<string> {
  const today = todayKey()
  const list = (await (await repo()).upcoming(toKey(toNum(today) - AGO), AGO + AHEAD))
    .filter((k) => (!k.by || charName.split('、').includes(k.by)) && !(k.log ?? k.focus) && (k.date >= today || !k.done)).slice(0, MOST)
  if (!list.length) return t('links.state.noPlans')
  return [t('links.state.plans'), ...list.map((k) => {
    const name = [k.date, hoursOf(k), k.name].filter(Boolean).join(' ') + (k.repeat ? `（${t(`repeat.${k.repeat}`)}）` : '')
    return `- ${k.done ? t('links.done', { name }) : name}`
  })].join('\n')
}
/** 給角色看的經期：最近一次、接下來，和今天記了沒。從沒記過時請他別主動問。 */
async function cycleState(): Promise<string> {
  const calendar = await repo()
  const { status, history: [last] } = await calendar.cycle()
  const { body } = await calendar.getDayPlan('me', todayKey())
  const today = body ? t('links.state.body', { list: bodyText(body, 'comma') }) : ''
  if (!last) return [t('links.state.noCycle'), today].filter(Boolean).join('；')
  const [start, end] = [toKey(last.start), toKey(last.end)]
  if (status.kind === 'on') return [t('links.state.on', { start, end, n: status.day }), today || t('links.state.noBody')].join('；')
  const next = status.kind === 'late' ? t('links.periodLate', { n: status.days })
    : status.kind === 'next' ? t('links.state.next', { day: toKey(status.start), n: status.left }) : t('links.state.lost')
  return [t('links.state.last', { start, end }), next, today].filter(Boolean).join('；')
}

export const chat: ChatExtension = {
  knows: [
    {
      id: 'mood', label: 'calendar.links.mood', short: 'calendar.links.moodShort', icon: 'heart', defaultOn: true,
      build: async () => {
        const { mood } = await (await repo()).getDayPlan('me', todayKey())
        return mood ? t('links.moodText', { mood: t(`moods.${mood}`) }) : ''
      },
    },
    {
      id: 'tasks', label: 'calendar.links.tasks', short: 'calendar.links.tasksShort', icon: 'checklist', defaultOn: true,
      build: async () => {
        const { tasks, remarks } = await (await repo()).getDayPlan('me', todayKey())
        const line = tasks.map((x) => {
          const name = x.time ? `${x.time} ${x.name}` : x.name
          return x.done ? t('links.done', { name }) : name
        })
        // 完成的計劃下面聊過什麼，他在聊天裡接得上。
        const talk = tasks.flatMap((x) => {
          const said = remarks.filter((r) => r.planId === x.id)
          return x.done && said.length ? [t('links.remarks', { name: x.name, list: said.slice(-TALK).map((r) => `${r.name}：${r.text}`).join('；') })] : []
        })
        return line.length ? [t('links.tasksText', { list: line.join('、') }), ...talk].join('\n') : ''
      },
    },
    {
      id: 'period', label: 'calendar.links.period', short: 'calendar.links.periodShort', icon: 'drop', defaultOn: true, solo: true,
      build: async () => (await Promise.all([cycleText(), bodyLine()])).filter(Boolean).join('；'),
    },
    { id: 'festival', label: 'calendar.links.festival', short: 'calendar.links.festivalShort', icon: 'star', defaultOn: true, build: async () => festivalText() },
  ],
  invites: [dateInvite],
  now: [{ id: 'date', build: nextDate }],
  actions: [
    {
      tag: 'date', label: 'calendar.links.plan', short: 'calendar.links.planShort', icon: 'calendar', guide: 'calendar.links.planGuide', defaultOn: true, anywhere: true, about: 'tasks',
      state: ({ charName }) => planState(charName),
      run: async (text, { charName }) => joined(await editPlans(await repo(), text, charName)) || false,
    },
    {
      tag: 'cycle', label: 'calendar.links.cycle', short: 'calendar.links.cycleShort', icon: 'drop', guide: 'calendar.links.cycleGuide', defaultOn: true, anywhere: true, group: 'never', about: 'period',
      state: cycleState,
      run: async (text) => joined(await editCycle(await repo(), text)) || false,
    },
    {
      tag: 'feel', label: 'calendar.links.feel', short: 'calendar.links.feelShort', icon: 'heart', guide: 'calendar.links.feelGuide', defaultOn: true, anywhere: true, about: 'mood',
      state: async () => {
        const { mood } = await (await repo()).getDayPlan('me', todayKey())
        return mood ? t('links.state.feel', { mood: t(`moods.${mood}`) }) : t('links.state.noFeel')
      },
      run: async (text) => editMood(await repo(), text),
    },
  ],
}
