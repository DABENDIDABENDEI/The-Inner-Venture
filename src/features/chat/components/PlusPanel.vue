<script setup lang="ts">
// 輸入列下面的「＋」：讓角色先說話、打電話、邀請、從其他 App 挑東西分享、換裝扮。一頁兩排、每排四個，放不下時左右滑到下一頁。寬螢幕排成一排。
import { computed, ref } from 'vue'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { plusSheets, shareSources } from '@/core/links'
import { Icon, type IconName } from '@/ui'

const props = defineProps<{ chatId: string; agent: boolean; canCall: boolean }>()
const emit = defineEmits<{ pick: [source: string]; speak: []; dial: [] }>()
const { t } = useI18n()
const PAGE = 8
const SPEAK = 'speak'
const CALL = 'call'
/** 邀請排最前面，再來是有自己抽屜的（紅包禮物），其他照功能的順序。 */
const sources = () => {
  const all = shareSources()
  return [...all.filter((s) => s.key === 'chat/invite'), ...plusSheets(), ...all.filter((s) => s.key !== 'chat/invite')]
}
const pages = computed(() => {
  const all = [
    { key: SPEAK, label: t('chat.letHim'), icon: 'chat' as IconName, to: undefined, on: false },
    ...(props.canCall ? [{ key: CALL, label: t('chat.call.title'), icon: 'call' as IconName, to: undefined, on: false }] : []),
    ...sources().map((s) => ({ key: s.key, label: s.label, icon: s.icon as IconName, to: undefined, on: false })),
    { key: 'agent', label: t('chat.agent.title'), icon: 'bolt' as const, to: featureRoute('chat', 'agent', { id: props.chatId }), on: props.agent },
    { key: 'look', label: t('chat.look.title'), icon: 'palette' as const, to: featureRoute('chat', 'look', { id: props.chatId }), on: false },
  ]
  return Array.from({ length: Math.ceil(all.length / PAGE) }, (_, i) => all.slice(i * PAGE, (i + 1) * PAGE))
})
function tap(key: string): void {
  if (key === SPEAK) emit('speak')
  else if (key === CALL) emit('dial')
  else emit('pick', key)
}
const at = ref(0)
function onScroll(e: Event): void {
  const el = e.target as HTMLElement
  at.value = Math.round(el.scrollLeft / el.clientWidth)
}
</script>

<template>
  <div class="plus" role="group" :aria-label="t('chat.plus')">
    <div class="pages" @scroll.passive="onScroll">
      <div v-for="(page, i) in pages" :key="i" class="page">
        <template v-for="item in page" :key="item.key">
          <RouterLink v-if="item.to" class="tile" :data-go="item.key" :data-on="item.on || undefined" :to="item.to"><span class="ic"><Icon :name="item.icon" :size="26" /></span>{{ item.label }}</RouterLink>
          <button v-else type="button" class="tile" :data-source="item.key" @click="tap(item.key)"><span class="ic"><Icon :name="item.icon" :size="26" /></span>{{ item.label }}</button>
        </template>
      </div>
    </div>
    <div v-if="pages.length > 1" class="dots" aria-hidden="true"><i v-for="(_, i) in pages" :key="i" :data-on="i === at || undefined" /></div>
  </div>
</template>

<style scoped>
@layer features {
  .plus { height: 100%; display: flex; flex-direction: column; }
  .pages { flex: 1; min-height: 0; display: flex; overflow: auto hidden; scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none; }
  .pages::-webkit-scrollbar { display: none; }
  .page { flex: 0 0 100%; scroll-snap-align: start; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); align-content: start; gap: 12px 4px; padding-top: 14px; }
  .tile { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; line-height: 17px; color: var(--text); text-decoration: none; }
  .ic { width: 54px; height: 54px; border-radius: 15px; display: grid; place-items: center; background: var(--room-field, var(--ghost-bg)); color: var(--text-soft); }
  .tile:hover .ic { color: var(--text); }
  .tile[data-on] .ic { background: var(--accent-soft); color: var(--accent); }
  .dots { flex: none; display: flex; justify-content: center; gap: 8px; padding: 4px 0 6px; }
  .dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--text-soft); opacity: 0.3; }
  .dots i[data-on] { opacity: 0.9; }
  @container phone (min-width: 600px) { .page { grid-template-columns: repeat(8, 76px); } }
}
</style>
