<script setup lang="ts">
// 某一天的計劃：上面是日期、天氣、心情和進度，下面兩個疊起來的資料夾是未完成和已完成。完成的計劃下面有角色的留言。
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, ChoiceSheet, EmptyState, FloatButton, GlassButton, Icon, MenuSheet, ThemeFlipButton, type MenuItem } from '@/ui'
import DayHead from '../components/DayHead.vue'
import DayScene from '../components/DayScene.vue'
import NoteSheet from '../components/NoteSheet.vue'
import PlanFolder from '../components/PlanFolder.vue'
import RemarkSheet from '../components/RemarkSheet.vue'
import TaskRow from '../components/TaskRow.vue'
import TaskSheet from '../components/TaskSheet.vue'
import { useDayPlan } from '../composables/useDayPlan'
import { useFlight } from '../composables/useFlight'
import { CHEER_MANY, cheerMany, setCheerMany, writersOf } from '../logic/cheer'
import { todayKey } from '../logic/dates'
import type { Remark, Task } from '../types'

const { t } = useI18n()
const router = useRouter()
const root = ref<HTMLElement>()
const show = useFlight(root)
const { plan, loading, error, reload, done, todo, setMood, setNote, toggle, save, remove, date, own } = useDayPlan(show)
const isToday = date === todayKey()
const editing = ref(false)
const picked = ref<Task>()
function edit(task?: Task): void {
  picked.value = task
  editing.value = true
}
/** 今天自己的計劃，可以直接開始專注。 */
const focusOf = (k: Task) => (own && isToday && isUsable('pomodoro') ? featureRoute('pomodoro', 'home', { plan: k.id }) : undefined)
const noting = ref(false)
/** 全部完成幾次了，時鐘會跟著轉一圈。 */
const turns = ref(0)
watch(() => plan.value && !todo.value.length && !!done.value.length, (all, before) => { if (all && before === false) turns.value += 1 })

/** 打開哪一件的留言。從橫幅進來時網址上有。 */
const talking = ref(String(useRoute().query.talk ?? ''))
const talkOf = (id: string): Remark[] => plan.value?.remarks.filter((r) => r.planId === id) ?? []
const talked = computed(() => done.value.find((k) => k.id === talking.value))
const talkOpen = computed({ get: () => !!talked.value, set: (on) => { if (!on) talking.value = '' } })

const menu = ref(false)
const choosing = ref(false)
const many = ref(String(cheerMany()))
const cheer = computed({ get: () => many.value, set: (v) => { many.value = v; setCheerMany(Number(v)) } })
const cheers = computed(() => CHEER_MANY.map((n) => ({ id: String(n), label: t(`calendar.remark.many.${n}`) })))
const actions = computed<MenuItem[]>(() => [
  ...(own ? [{ id: 'note', icon: 'edit' as const, label: t('calendar.note.title') }, { id: 'cheer', icon: 'chat' as const, label: t('calendar.remark.setting'), note: t(`calendar.remark.many.${many.value}`) }] : []),
  { id: 'month', icon: 'calendar', label: t('calendar.day.month') },
])
function run(id: string): void {
  if (id === 'note') noting.value = true
  else if (id === 'cheer') choosing.value = true
  else void router.push(featureRoute('calendar'))
}
</script>

<template>
  <AppScreen screen="calendar-day" class="plan-day" feature="calendar" data-toasts="low" :title="t(isToday ? 'calendar.day.titleToday' : 'calendar.day.title')">
    <template #end>
      <div class="actions">
        <ThemeFlipButton />
        <GlassButton variant="round" :aria-label="t('common.more')" @click="menu = true"><Icon name="more" /></GlassButton>
      </div>
    </template>
    <template #top><DayScene :date="date" :live="isToday" :turns="turns" /></template>
    <AsyncBlock :loading="loading && !plan" :error="error" @retry="reload">
      <div v-if="plan" ref="root" class="stack">
        <DayHead :date="date" :own="own" :done="done.length" :todo="todo.length" :mood="plan.mood" :note="plan.note" @mood="setMood" @write="noting = true" />
        <PlanFolder id="todo" class="first" :show="show" :count="todo.length">
          <TaskRow v-for="k in todo" :key="k.id" :task="k" :focus-to="focusOf(k)" @toggle="toggle(k.id)" @edit="edit(k)" />
          <EmptyState v-if="!todo.length" :text="t(done.length ? 'calendar.day.allDone' : 'calendar.day.empty')" />
        </PlanFolder>
        <PlanFolder id="done" class="last" :show="show" :count="done.length">
          <TaskRow v-for="k in done" :key="k.id" :task="k" :talk="own ? talkOf(k.id) : undefined" :writer="writersOf({ id: k.id, date })[0]" @toggle="toggle(k.id)" @edit="edit(k)" @talk="talking = k.id" />
          <EmptyState v-if="!done.length" :text="t('calendar.day.noneDone')" />
        </PlanFolder>
      </div>
    </AsyncBlock>
    <template #bottom><FloatButton class="add" icon="plus" shy :label="t('calendar.day.add')" data-act="add" @click="edit()" /></template>
    <TaskSheet v-model:open="editing" :task="picked" :date="date" @save="save" @remove="remove" />
    <NoteSheet v-model:open="noting" :note="plan?.note" @save="setNote" />
    <RemarkSheet v-model:open="talkOpen" :task="talked" :date="date" :talk="talkOf(talking)" />
    <MenuSheet v-model:open="menu" :title="t('calendar.day.title')" :items="actions" @pick="run" />
    <ChoiceSheet v-model:open="choosing" v-model="cheer" :title="t('calendar.remark.setting')" :options="cheers" :hint="t('calendar.remark.settingHint')" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  /* 內容一路到螢幕底下，留白放在最後（加號按鈕的位置）。資料夾只到內容的高度，下面看得到時鐘或桌布照片。 */
  .plan-day { z-index: 0; --foot: 0px; }
  .actions { display: flex; align-items: center; gap: 8px; }
  .stack { position: relative; min-height: 100%; padding-bottom: calc(92px + var(--safe-bottom)); display: flex; flex-direction: column; }
  .first { flex: none; margin-top: 14px; }
  .add { --float-right: max(28px, calc(50% - 340px)); --float-bottom: calc(28px + var(--safe-bottom)); }
  /* 進場：日期、兩個資料夾依序滑上來。 */
  @media (prefers-reduced-motion: no-preference) {
    .stack > :deep(:not(.ghost)) { animation: rise 0.5s cubic-bezier(0.2, 0.9, 0.3, 1) backwards; }
    .stack > .first { animation-delay: 0.08s; }
    .stack > .last { animation-delay: 0.16s; }
    @keyframes rise { from { opacity: 0; transform: translateY(26px); } }
  }
  /* 電腦寬度分成左右兩欄：左邊日期和鐘，右邊兩個資料夾。 */
  @container phone (min-width: 1000px) {
    .stack { display: grid; grid-template: auto 1fr / 380px minmax(0, 1fr); column-gap: 48px; padding-bottom: 16px; }
    .stack > :first-child { grid-row: 1 / -1; position: sticky; top: 0; align-self: start; }
    .first, .last { grid-column: 2; }
    .first { margin-top: 0; }
    .add { --float-right: max(28px, calc(50% - 520px)); }
  }
}
</style>
