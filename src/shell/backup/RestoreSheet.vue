<script setup lang="ts">
// 選了備份檔之後：列出裡面有什麼、現在有多少，選要換掉哪些再還原。
import { computed, ref, watch } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, ToggleSwitch } from '@/ui'
import SettingsRow from '../components/settings/SettingsRow.vue'
import { formatBytes } from './backupFile'
import type { Counts, OpenBackup } from './content'
import { summarize } from './summary'
import { SETTINGS } from './useBackup'

const props = defineProps<{ backup: OpenBackup | null; now: Counts; busy: boolean }>()
const emit = defineEmits<{ close: []; restore: [picked: ReadonlySet<string>] }>()
const { t } = useI18n()
const open = computed({ get: () => !!props.backup, set: (v: boolean) => { if (!v && !props.busy) emit('close') } })
const items = computed(() => summarize(props.backup?.counts ?? {}, t))
const here = computed(() => new Map(summarize(props.now, t).map((x) => [x.id, x.amount])))
const off = ref(new Set<string>())
watch(() => props.backup, () => { off.value = new Set() })
const picked = computed(() => new Set([SETTINGS, ...items.value.map((x) => x.id)].filter((id) => !off.value.has(id))))
function toggle(id: string, on: boolean): void {
  const next = new Set(off.value)
  if (on) next.delete(id)
  else next.add(id)
  off.value = next
}
const hint = (id: string, amount: string): string => [t('shell.backup.saved', { list: amount }), here.value.has(id) ? t('shell.backup.now', { list: here.value.get(id) }) : t('shell.backup.nowNone')].join('\n')
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('shell.backup.sheetTitle')">
    <div v-if="backup" class="body">
      <p class="about">{{ t('shell.backup.made', { time: backup.createdAt ? formatDateTime(new Date(backup.createdAt)) : '—', size: formatBytes(backup.size) }) }}</p>
      <p class="about">{{ t(backup.secrets ? 'shell.backup.withKeys' : 'shell.backup.withoutKeys') }}</p>
      <div class="list">
        <SettingsRow v-for="x in items" :key="x.id" :icon="x.icon" :title="x.name" :hint="hint(x.id, x.amount)" :data-item="x.id">
          <ToggleSwitch :model-value="!off.has(x.id)" :label="x.name" @update:model-value="toggle(x.id, $event)" />
        </SettingsRow>
        <SettingsRow icon="gear" :title="t('shell.backup.settings')" :hint="t('shell.backup.settingsHint')" :data-item="SETTINGS">
          <ToggleSwitch :model-value="!off.has(SETTINGS)" :label="t('shell.backup.settings')" @update:model-value="toggle(SETTINGS, $event)" />
        </SettingsRow>
      </div>
      <p class="about">{{ t('shell.backup.sheetNote') }}</p>
      <p v-if="items.length && !backup.images" class="about">{{ t('shell.backup.noPictures') }}</p>
    </div>
    <template #actions><GlassButton block :disabled="busy || !picked.size" @click="emit('restore', picked)">{{ t(busy ? 'shell.backup.restoring' : 'shell.backup.confirm') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .body { --row-pad: 0px; container-type: inline-size; padding-bottom: 8px; }
  .about { font-size: 13px; line-height: 1.6; color: var(--settings-muted); }
  .list { margin: 8px 0 12px; border-block: 1px solid var(--hairline); }
  .list :deep(.hint) { white-space: pre-line; }
}
</style>
