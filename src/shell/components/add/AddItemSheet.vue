<script setup lang="ts">
// 「新增組件」：上面是所有組件（可以先選尺寸、看預覽，同一個可以放好幾份），下面是不在桌面上的 App。點了放到目前這一頁。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { getFeature, type WidgetSize } from '@/core/feature'
import { BottomSheet, EmptyState, Icon, type IconName } from '@/ui'
import { addToPage } from '../../layout/cellStore'
import { addable, addItem, itemKey, surface, widgetCount } from '../../layout/layoutStore'
import { SHELL_APPS } from '../../composables/useHomeItems'
import type { HomeItem, HomePage } from '../../layout/homeLayout'
import WidgetPickCard from './WidgetPickCard.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ pageId: HomePage['id'] }>()
const { t } = useI18n()
const widgets = computed(() => addable.value.flatMap((item) => {
  if (item.kind !== 'widget') return []
  const feature = getFeature(item.feature)
  const widget = feature?.widgets?.find((w) => w.id === item.widget)
  return feature && widget ? [{ item, feature, widget, count: widgetCount(feature.id, widget.id) }] : []
}))
interface AppRow { item: HomeItem; name: string; icon: IconName }
const apps = computed(() => addable.value.flatMap((item): AppRow[] => {
  if (item.kind === 'widget') return []
  if (item.kind === 'shell') return [{ item, name: t(SHELL_APPS[item.id].label), icon: SHELL_APPS[item.id].icon as IconName }]
  const f = getFeature(item.feature)
  return [{ item, name: t(f?.name ?? item.feature), icon: (f?.icon ?? 'puzzle') as IconName }]
}))
function add(item: HomeItem, size?: WidgetSize): void {
  const next = item.kind === 'widget' && size ? { ...item, size } : item
  if (surface.value === 'phone') addToPage(next, props.pageId)
  else addItem(next, props.pageId)
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('shell.edit.addTitle')">
    <EmptyState v-if="!widgets.length && !apps.length" :text="t('shell.edit.nothingToAdd')" />
    <h3 v-if="widgets.length" class="sec">{{ t('shell.edit.kindWidget') }}</h3>
    <WidgetPickCard v-for="w in widgets" :key="itemKey(w.item)" :feature="w.feature" :widget="w.widget" :count="w.count" @add="add(w.item, $event)" />
    <h3 v-if="apps.length" class="sec">{{ t('shell.edit.kindApp') }}</h3>
    <button v-for="r in apps" :key="itemKey(r.item)" type="button" class="row" @click="add(r.item)">
      <span class="ic"><Icon :name="r.icon" :size="20" /></span>
      <span class="name">{{ r.name }}</span>
      <Icon name="plus" :size="18" />
    </button>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .sec { margin: 10px 0 2px; font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 1px; opacity: 0.7; }
  .row { width: 100%; height: 56px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid var(--hairline); color: inherit; text-align: left; }
  .ic { width: 38px; height: 38px; border-radius: 12px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--glass-border); background: var(--icon-bg); }
  .name { flex: 1; font-size: 14px; }
}
</style>
