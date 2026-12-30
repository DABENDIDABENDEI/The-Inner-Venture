<script setup lang="ts">
// 這支手機的設定：立即更新、隔多久自動更新、被發現的機會、鎖定、清空。清空會先問。
import { computed, ref } from 'vue'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, ModalDialog, SegPick } from '@/ui'
import type { CharacterSummary } from '@/core/identity'
import { EVERY, everyOf } from '../logic/refresh'
import { catchOf } from '../logic/session'
import { CATCHES, type Catch, type PhoneContents } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ owner: CharacterSummary; phone: PhoneContents; busy: boolean; unlocked: boolean }>()
const emit = defineEmits<{ refresh: []; every: [hours: number]; catch: [chance: Catch]; lock: []; clear: [] }>()
const { t } = useI18n()
const every = computed({ get: () => String(everyOf(props.phone)), set: (v) => emit('every', Number(v)) })
const options = computed(() => EVERY.map((h) => ({ v: String(h), label: h ? t('his-phone.every.hours', { n: h }) : t('his-phone.every.off') })))
const caught = computed({ get: () => catchOf(props.phone), set: (v) => emit('catch', v) })
const chances = computed(() => CATCHES.map((v) => ({ v, label: t(`his-phone.catch.${v}`) })))
const confirming = ref(false)
function lock(): void {
  open.value = false
  emit('lock')
}
function refresh(): void {
  open.value = false
  emit('refresh')
}
function clear(): void {
  open.value = false
  emit('clear')
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('his-phone.of', { name: owner.name })">
    <div class="set">
      <span class="label">{{ t('his-phone.every.title') }}</span>
      <SegPick v-model="every" block :options="options" :label="t('his-phone.every.title')" />
      <p class="hint">{{ t('his-phone.every.hint') }}</p>
    </div>
    <div class="set">
      <span class="label">{{ t('his-phone.catch.title') }}</span>
      <SegPick v-model="caught" block :options="chances" :label="t('his-phone.catch.title')" />
      <p class="hint">{{ t('his-phone.catch.hint', { name: owner.name }) }}</p>
    </div>
    <GlassButton v-if="aiReady" block :disabled="busy" data-act="refresh" @click="refresh">{{ busy ? t('his-phone.updating') : t('his-phone.update') }}</GlassButton>
    <RouterLink v-else class="row" to="/settings/api">{{ t('his-phone.setup') }}</RouterLink>
    <button v-if="unlocked" type="button" class="row" data-act="lock" @click="lock">{{ t('his-phone.lockBack') }}</button>
    <button type="button" class="row danger" data-act="clear" @click="confirming = true">{{ t('his-phone.clear.do') }}</button>
  </BottomSheet>
  <ModalDialog v-model:open="confirming" danger :title="t('his-phone.clear.ask', { name: owner.name })" :message="t('his-phone.clear.hint')" :confirm-text="t('his-phone.clear.yes')" @confirm="clear" />
</template>

<style scoped>
@layer features {
  .set { display: flex; flex-direction: column; gap: 10px; padding-bottom: 14px; }
  .label { font-size: 15px; }
  .set :deep([data-part=segment] button) { height: 36px; padding: 0 4px; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .row { width: 100%; min-height: 48px; padding: 0; margin-top: 6px; display: flex; align-items: center; justify-content: center; font-size: 15px; color: inherit; text-decoration: none; }
  .danger { color: var(--danger); }
}
</style>
