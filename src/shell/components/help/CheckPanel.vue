<script setup lang="ts">
// 自檢分頁：每一項的結果，有問題的排前面，旁邊有按鈕可以處理。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon, type IconName } from '@/ui'
import SettingsGroup from '../SettingsGroup.vue'
import type { CheckItem, CheckState } from '../../help/checks'

const props = defineProps<{ items: CheckItem[]; bad: number; busy: boolean }>()
const emit = defineEmits<{ run: []; go: [CheckItem]; copy: []; ask: [] }>()
const { t } = useI18n()
const ORDER: Record<CheckState, number> = { bad: 0, busy: 1, info: 1, ok: 2 }
const MARKS: Record<CheckState, IconName> = { bad: 'info', busy: 'clock', info: 'info', ok: 'check' }
const rows = computed(() => [...props.items].sort((a, b) => ORDER[a.state] - ORDER[b.state]))
const summary = computed(() => (!props.items.length ? t('shell.help.check.running') : props.bad ? t('shell.help.check.found', { n: props.bad }) : t('shell.help.check.allGood')))
</script>

<template>
  <div class="check">
    <SettingsGroup :note="t('shell.help.check.testNote')">
      <div class="head" role="status" :data-state="bad ? 'bad' : 'ok'">
        <strong>{{ summary }}</strong>
        <GlassButton variant="ghost" size="sm" :disabled="busy" @click="emit('run')">{{ t(busy ? 'shell.help.check.running' : 'shell.help.check.run') }}</GlassButton>
      </div>
      <div v-for="i in rows" :key="i.id" class="row" data-part="list-row" :data-check="i.id" :data-state="i.state">
        <span class="mark"><Icon :name="MARKS[i.state]" :size="18" /></span>
        <span class="text"><span class="name">{{ t(`shell.help.check.items.${i.id}`) }}</span><span class="what">{{ i.text }}</span></span>
        <GlassButton v-if="i.go" :variant="i.state === 'bad' ? 'pill' : 'ghost'" size="sm" @click="emit('go', i)">{{ t(`shell.help.check.go.${i.go}`) }}</GlassButton>
      </div>
    </SettingsGroup>
    <div class="more">
      <GlassButton variant="ghost" :disabled="!items.length" @click="emit('copy')">{{ t('shell.help.check.copy') }}</GlassButton>
      <GlassButton v-if="bad" @click="emit('ask')">{{ t('shell.help.check.askAi') }}</GlassButton>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .check { display: flex; flex-direction: column; gap: 16px; }
  .head { padding: 10px var(--row-pad); display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 16px; line-height: 1.4; }
  .head strong { font-weight: 600; }
  .row { min-height: 60px; padding: 10px var(--row-pad); display: flex; align-items: center; gap: 12px; border-top: 1px solid var(--hairline); }
  .mark { flex: none; display: flex; color: var(--settings-muted); }
  [data-state='ok'] .mark { color: var(--settings-ok); }
  [data-state='bad'] .mark { color: var(--settings-danger); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .name { font-size: 15px; line-height: 1.4; color: var(--settings-text); }
  .what { font-size: 12.5px; line-height: 1.5; color: var(--settings-muted); overflow-wrap: anywhere; }
  .more { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
}
</style>
