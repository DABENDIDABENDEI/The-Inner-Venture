<script setup lang="ts">
// 「新增組件」：列出被刪掉的 App 和組件，點一下放回目前這一頁。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { getFeature } from '@/core/feature'
import { BottomSheet, EmptyState, Icon, type IconName } from '@/ui'
import { addable, addItem, itemKey } from '../layout/layoutStore'
import { SHELL_APPS } from '../composables/useHomeItems'
import type { HomeItem, HomePage } from '../layout/homeLayout'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ pageId: HomePage['id'] }>()
const { t } = useI18n()
const rows = computed(() => addable.value.map((item) => {
  if (item.kind === 'shell') return { item, name: t(SHELL_APPS[item.id].label), icon: SHELL_APPS[item.id].icon as IconName, kind: t('shell.edit.kindApp') }
  const f = getFeature(item.feature)
  const kind = item.kind === 'widget' ? t('shell.edit.kindWidget') : t('shell.edit.kindApp')
  return { item, name: t(f?.name ?? item.feature), icon: (f?.icon ?? 'puzzle') as IconName, kind }
}))
function add(item: HomeItem): void {
  addItem(item, props.pageId)
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('shell.edit.addTitle')">
    <EmptyState v-if="!rows.length" :text="t('shell.edit.nothingToAdd')" />
    <button v-for="r in rows" :key="itemKey(r.item)" type="button" class="row" @click="add(r.item)">
      <span class="ic"><Icon :name="r.icon" :size="20" /></span>
      <span class="name">{{ r.name }}</span>
      <span class="kind">{{ r.kind }}</span>
      <Icon name="plus" :size="18" />
    </button>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .row { width: 100%; height: 56px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid var(--hairline); color: inherit; text-align: left; }
  .ic { width: 38px; height: 38px; border-radius: 12px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--glass-border); background: var(--icon-bg); }
  .name { flex: 1; font-size: 14px; }
  .kind { font-size: 11px; opacity: 0.7; }
}
</style>
