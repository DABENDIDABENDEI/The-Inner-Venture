<script setup lang="ts">
// 一件計劃：左邊的圓圈打勾，點文字編輯，中間是多久。沒做完的可以直接去番茄鐘專注（focusTo）；做完的右邊是留言（talk 有給才有），還沒看的那句直接顯示在下面。
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'
import { hoursOf, lengthOf, shortLength } from '../logic/hours'
import type { Remark, Task } from '../types'

const props = defineProps<{ task: Task; focusTo?: RouteLocationRaw; talk?: Remark[]; writer?: string }>()
const emit = defineEmits<{ toggle: []; edit: []; talk: [] }>()
const { t } = useI18n()
const more = computed(() => [
  props.task.repeat && t(`calendar.repeat.${props.task.repeat}`), props.task.focus && t('calendar.focus.note', { n: props.task.focus }),
  props.task.by && t('calendar.task.by', { name: props.task.by }), props.task.note,
].filter(Boolean).join(' · '))
/** 排了多久；沒排的，做完後看專注了多久。 */
const long = computed(() => shortLength(lengthOf(props.task) || (props.task.done ? props.task.focus ?? 0 : 0)))
const hours = computed(() => hoursOf(props.task))
const fresh = computed(() => (props.task.done ? [...props.talk ?? []].reverse().find((r) => r.fresh) : undefined))
</script>

<template>
  <div class="row" data-part="list-row" :data-state="task.done ? 'done' : 'todo'" :data-task="task.id">
    <button
      type="button" role="checkbox" class="check" :aria-checked="task.done"
      :aria-label="t(task.done ? 'calendar.day.markTodo' : 'calendar.day.markDone', { name: task.name })" @click="emit('toggle')"
    ><i /></button>
    <button type="button" class="main" :aria-label="t('calendar.task.editNamed', { name: task.name })" @click="emit('edit')">
      <span class="text"><span class="name">{{ task.name }}</span><span v-if="more" class="more">{{ more }}</span></span>
      <span class="when">
        <span class="long">{{ long || hours }}<Icon v-if="task.remind !== undefined && !task.done" name="bell" :size="13" /></span>
        <span v-if="long && hours" class="more">{{ hours }}</span>
      </span>
    </button>
    <RouterLink v-if="focusTo && !task.done" class="side" :to="focusTo" :aria-label="t('calendar.focus.start', { name: task.name })"><Icon name="timer" :size="20" /></RouterLink>
    <button v-if="talk && task.done" type="button" class="side talk" data-act="talk" :data-state="fresh ? 'fresh' : undefined" :aria-label="t('calendar.remark.open', { name: task.name, n: talk.length })" @click="emit('talk')">
      <Icon name="chat" :size="21" />
      <span v-if="writer" class="dots" role="status" :aria-label="t('calendar.remark.writing', { name: writer })"><i /><i /><i /></span>
      <span v-else-if="talk.length" :key="talk.length" class="count">{{ talk.length }}</span>
    </button>
    <button v-if="fresh" :key="fresh.id" type="button" class="said" data-act="said" @click="emit('talk')">
      <AvatarBlob :seed="fresh.seed" :asset-id="fresh.avatarId" :size="24" shape="round" /><span class="line">{{ fresh.text }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .row { min-height: 54px; display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; }
  .check { width: 44px; height: 44px; flex: none; display: grid; place-items: center; }
  .check i { width: 18px; height: 18px; border: 1.8px solid rgb(var(--ink-rgb) / 0.75); border-radius: 50%; transition: background-color 0.2s, box-shadow 0.2s; }
  .row[data-state='done'] .check i { background: var(--accent); border-color: var(--accent); box-shadow: inset 0 0 0 2.5px var(--folder-bg, var(--panel-bg)); }
  .row[data-ticking='true'] .check i { background: var(--accent); border-color: var(--accent); box-shadow: inset 0 0 0 2.5px var(--folder-bg, var(--panel-bg)); }
  .row[data-ticking='false'] .check i { background: transparent; border-color: rgb(var(--ink-rgb) / 0.75); box-shadow: none; }
  .check:active i { scale: 0.8; }
  .main { min-width: 0; min-height: 48px; display: flex; align-items: center; gap: 8px; text-align: start; color: inherit; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .when { flex: none; width: 80px; display: flex; flex-direction: column; font-variant-numeric: tabular-nums; }
  .name { font-size: 15.5px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }
  .long { min-height: 21px; display: flex; align-items: center; gap: 5px; font-size: 14.5px; font-weight: 600; line-height: 1.45; }
  .more { font-size: 12px; line-height: 1.5; color: var(--text-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .when :deep(svg) { flex: none; opacity: 0.6; }
  .row[data-state='done'] :is(.name, .long) { color: var(--text-soft); font-weight: var(--weight-regular); }
  .side { width: 48px; height: 44px; flex: none; display: flex; align-items: center; justify-content: center; gap: 5px; border-radius: 22px; color: inherit; }
  .talk { font-size: 14px; color: var(--text-soft); font-variant-numeric: tabular-nums; }
  .talk[data-state='fresh'] { color: var(--accent); font-weight: 600; }
  .side:active { scale: 0.9; }
  /* 角色正在寫。 */
  .dots { display: flex; gap: 3px; }
  .dots i { width: 4px; height: 4px; border-radius: 50%; background: var(--accent); }
  /* 剛留的那一句，接在計劃下面；看過就收起來。 */
  .said {
    grid-column: 2 / -1; justify-self: start; max-width: 100%; min-height: 36px; margin: 0 8px 8px -2px; padding: 6px 14px 6px 6px; display: flex; align-items: center; gap: 8px; text-align: start;
    border: 1px solid var(--ghost-border); border-radius: 4px 18px 18px; background: var(--glass-solid); color: var(--text); font-size: 13px; line-height: 1.5; transform-origin: 12px 0;
  }
  .said .line { min-width: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  /* 從一個資料夾飛到另一個時的樣子（useFlight.ts）。 */
  .ghost { position: absolute; z-index: 5; margin: 0; border-radius: 20px; background: var(--glass-solid); box-shadow: 0 8px 22px rgb(var(--shadow-rgb) / 0.28); pointer-events: none; will-change: transform; }
  @media (prefers-reduced-motion: no-preference) {
    .count { animation: pop 0.45s cubic-bezier(0.3, 1.6, 0.5, 1) backwards; }
    .said { animation: pop 0.5s 0.12s cubic-bezier(0.3, 1.4, 0.5, 1) backwards; }
    .dots i { animation: hop 1.1s ease-in-out infinite; }
    .dots i:nth-child(2) { animation-delay: 0.15s; }
    .dots i:nth-child(3) { animation-delay: 0.3s; }
    @keyframes pop { from { opacity: 0; scale: 0.5; } }
    @keyframes hop { 0%, 60%, 100% { translate: 0 0; opacity: 0.45; } 30% { translate: 0 -5px; opacity: 1; } }
  }
  .side:hover { color: var(--accent); }
  @media (prefers-reduced-motion: reduce) { .check i { transition: none; } }
}
</style>
