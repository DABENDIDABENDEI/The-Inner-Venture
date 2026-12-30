<script setup lang="ts">
// 自動備份清單：各個地方、各台裝置存的都在這裡，選一份還原或刪除。
import { computed, ref, watch } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { BottomSheet, EmptyState, GlassButton, Icon, LoadingState, ModalDialog, showToast } from '@/ui'
import type { Saved } from './auto/types'
import { formatBytes } from './backupFile'
import { useSavedBackups } from './useSavedBackups'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ busy: boolean }>()
defineEmits<{ pick: [saved: Saved] }>()
const { t } = useI18n()
const { list, problems, loading, load, remove } = useSavedBackups()
const removing = ref<Saved>()
const confirming = computed({ get: () => !!removing.value, set: (v) => { if (!v) removing.value = undefined } })
watch(open, (v) => { if (v) void load() }, { immediate: true })
const about = (x: Saved): string => [t(`shell.backup.auto.place.${x.place}`), x.place === 'local' ? '' : x.mine ? t('shell.backup.auto.mine', { device: x.device }) : x.device, formatBytes(x.size)].filter(Boolean).join(' · ')
async function drop(): Promise<void> {
  const one = removing.value
  if (!one) return
  const problem = await remove(one)
  showToast(t(problem ? `shell.backup.auto.problem.${problem}` : 'shell.backup.dropped'), problem ? 'error' : 'info')
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('shell.backup.auto.saved')">
    <div class="body" data-part="saved-backups">
      <LoadingState v-if="loading && !list.length" />
      <EmptyState v-else-if="!list.length && !problems.length" :text="t('shell.backup.auto.empty')" />
      <p v-for="x in problems" :key="x.place" class="bad" role="status">{{ t('shell.backup.auto.unread', { place: t(`shell.backup.auto.place.${x.place}`), reason: t(`shell.backup.auto.problem.${x.problem}`) }) }}</p>
      <ul class="list">
        <li v-for="x in list" :key="`${x.place}:${x.id}`" :data-place="x.place" :data-mine="x.mine">
          <span class="text"><span class="when">{{ formatDateTime(new Date(x.at)) }}</span><span class="about">{{ about(x) }}</span></span>
          <GlassButton variant="ghost" size="sm" :disabled="busy" @click="$emit('pick', x)">{{ t('shell.backup.confirm') }}</GlassButton>
          <button type="button" class="drop" :aria-label="t('shell.backup.auto.remove', { time: formatDateTime(new Date(x.at)) })" @click="removing = x"><Icon name="trash" :size="18" /></button>
        </li>
      </ul>
      <p v-if="busy" class="about" role="status">{{ t('shell.backup.reading') }}</p>
    </div>
    <ModalDialog v-model:open="confirming" :title="t('shell.backup.auto.removeTitle')" :message="t('shell.backup.auto.removeBody')" :confirm-text="t('shell.backup.undoDrop')" danger @confirm="drop" />
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .body { padding-bottom: 12px; }
  .list li { min-height: 60px; padding: 8px 0; display: flex; align-items: center; gap: 8px; }
  .list li + li { border-top: 1px solid var(--hairline); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .when { font-size: 15px; }
  .about { font-size: 12.5px; line-height: 1.5; color: var(--settings-muted); }
  .bad { margin-bottom: 8px; font-size: 13px; line-height: 1.6; color: var(--danger); }
  .drop { width: 44px; height: 44px; flex: none; display: grid; place-items: center; color: var(--settings-muted); }
}
</style>
