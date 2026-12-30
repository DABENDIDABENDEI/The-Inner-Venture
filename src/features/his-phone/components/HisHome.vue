<script setup lang="ts">
// 解鎖後的他的桌面：認識你幾天、最近的照片、置頂的備忘錄，下面是 App（有新內容的亮一個點）和 Dock。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import { openFrom } from '../composables/useOrigin'
import { busy, failures } from '../logic/refresh'
import { dayOf } from '../logic/when'
import type { HisAppId, PhoneContents } from '../types'
import PhoneStatus from './PhoneStatus.vue'
import ShotPic from './ShotPic.vue'

const props = defineProps<{ phone: PhoneContents; since?: number; user: string }>()
const emit = defineEmits<{ open: [app: HisAppId]; refresh: [] }>()
const { t } = useI18n()
const GRID: { id: HisAppId; icon: IconName }[] = [{ id: 'memo', icon: 'edit' }, { id: 'wallet', icon: 'wallet' }, { id: 'usage', icon: 'chart' }, { id: 'calls', icon: 'call' }]
const DOCK: { id: HisAppId; icon: IconName }[] = [{ id: 'chats', icon: 'chat' }, { id: 'browser', icon: 'globe' }, { id: 'album', icon: 'photo' }, { id: 'music', icon: 'music' }]
const days = computed(() => (props.since ? dayOf(props.since) : 0))
const shot = computed(() => props.phone.shots.find((s) => !s.gone))
const memo = computed(() => props.phone.memos.find((m) => m.pinned) ?? props.phone.memos[0])
function go(e: MouseEvent, id: HisAppId): void {
  openFrom(e)
  emit('open', id)
}
</script>

<template>
  <div class="home">
    <div class="widgets">
      <button v-if="days" type="button" class="card days" :data-wide="!shot || undefined" data-part="his-days" @click="go($event, 'chats')">
        <span class="small">{{ t('his-phone.days.with', { user }) }}</span><span class="big">{{ days }}</span><span class="small">{{ t('his-phone.days.unit') }}</span>
      </button>
      <button v-if="shot" type="button" class="card pic" :data-wide="!days || undefined" :aria-label="t('his-phone.apps.album')" @click="go($event, 'album')"><ShotPic :shot="shot" /><span class="cap">{{ shot.note || shot.what }}</span></button>
      <button v-if="memo" type="button" class="card memo-card" @click="go($event, 'memo')"><b>{{ memo.title }}</b><span>{{ memo.body.split('\n')[0] }}</span></button>
    </div>
    <div class="apps">
      <button v-for="a in GRID" :key="a.id" type="button" class="app" :data-app="a.id" @click="go($event, a.id)">
        <span class="tile" :style="{ background: `var(--his-app-${a.id})` }"><Icon :name="a.icon" :size="29" :stroke-width="1.7" /><i v-if="phone.fresh?.includes(a.id)" class="new" role="img" :aria-label="t('his-phone.fresh')" /></span>
        <span class="label">{{ t(`his-phone.apps.${a.id}`) }}</span>
      </button>
    </div>
    <PhoneStatus class="state" :busy="!!busy[phone.id]" :failure="failures[phone.id]" :made-at="phone.madeAt" @refresh="emit('refresh')" />
    <div class="tray" data-part="his-dock">
      <button v-for="a in DOCK" :key="a.id" type="button" class="app" :data-app="a.id" :aria-label="t(`his-phone.apps.${a.id}`)" @click="go($event, a.id)">
        <span class="tile" :style="{ background: `var(--his-app-${a.id})` }"><Icon :name="a.icon" :size="29" :stroke-width="1.7" /><i v-if="phone.fresh?.includes(a.id)" class="new" role="img" :aria-label="t('his-phone.fresh')" /></span>
      </button>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .home { height: 100%; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; gap: 20px; padding: 10px 18px 6px; animation: land 0.42s cubic-bezier(.2, .8, .2, 1); }
  .home::-webkit-scrollbar { display: none; }
  .widgets { flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .card { position: relative; min-width: 0; overflow: hidden; color: inherit; text-align: start; border-radius: 24px; background: rgb(var(--his-ink-rgb) / 0.2); backdrop-filter: blur(20px) saturate(1.3); -webkit-backdrop-filter: blur(20px) saturate(1.3); box-shadow: inset 0 0 0 1px rgb(var(--his-ink-rgb) / 0.14); }
  .days, .pic { height: clamp(112px, 41cqw, 168px); }
  .days { padding: 15px 16px; display: flex; flex-direction: column; justify-content: space-between; }
  .small { font-size: 13.5px; line-height: 1.4; }
  .days[data-wide] { height: auto; gap: 6px; }
  .big { font-size: 58px; font-weight: var(--weight-light); line-height: 0.9; font-variant-numeric: tabular-nums; }
  .cap { position: absolute; inset: auto 0 0; padding: 26px 13px 11px; font-size: 12.5px; line-height: 1.4; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; background: linear-gradient(transparent, rgb(var(--his-shade-rgb) / 0.6)); }
  [data-wide], .memo-card { grid-column: 1 / -1; }
  .memo-card { padding: 13px 16px; display: flex; flex-direction: column; gap: 3px; font-size: 13.5px; line-height: 1.5; }
  .memo-card b { font-size: 14.5px; font-weight: 500; }
  .memo-card span { opacity: 0.88; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .apps, .tray { flex: none; display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px 8px; }
  .app { display: flex; flex-direction: column; align-items: center; gap: 7px; color: inherit; }
  .tile { position: relative; width: 60px; height: 60px; border-radius: 16.5px; display: grid; place-items: center; box-shadow: 0 6px 14px -8px rgb(var(--his-shade-rgb) / 0.7), inset 0 0 0 0.5px rgb(var(--his-ink-rgb) / 0.35); transition: transform 0.15s ease, filter 0.15s ease; }
  .app:active .tile { transform: scale(0.92); filter: brightness(0.86); }
  .new { position: absolute; top: -4px; inset-inline-end: -4px; width: 14px; height: 14px; border-radius: 50%; background: var(--his-alert); box-shadow: 0 0 0 1.5px rgb(var(--his-ink-rgb)); }
  .label { font-size: 12px; text-shadow: 0 1px 5px rgb(var(--his-shade-rgb) / 0.5); }
  .state { margin-top: auto; text-shadow: 0 1px 5px rgb(var(--his-shade-rgb) / 0.5); }
  .tray { padding: 13px 10px; border-radius: 30px; background: rgb(var(--his-ink-rgb) / 0.22); backdrop-filter: blur(24px) saturate(1.4); -webkit-backdrop-filter: blur(24px) saturate(1.4); }
  @container his (max-width: 350px) { .home { padding-inline: 12px; } .tile { width: 52px; height: 52px; } }
  @container his (min-width: 520px) { .widgets { grid-template-columns: repeat(4, 1fr); } .days, .pic { height: 108px; } .memo-card { grid-column: span 2; } .big { font-size: 38px; } }
  @keyframes land { from { opacity: 0; transform: scale(1.08); } }
  @media (prefers-reduced-motion: reduce) { .home { animation: none; } }
}
</style>
