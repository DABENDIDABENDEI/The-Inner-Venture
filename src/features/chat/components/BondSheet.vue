<script setup lang="ts">
// 他怎麼看你們：請他現在想一想，或你先替他起個頭。
import { reactive, watch } from 'vue'
import { aiReady } from '@/core/ai'
import { formatDateTime, useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField, useDraft } from '@/ui'
import type { Bond } from '../types'
import PromptLink from './PromptLink.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ chatId: string; bond?: Bond; busy: boolean }>()
const emit = defineEmits<{ save: [name: string, feeling: string]; ask: [] }>()
const { t } = useI18n()
const form = reactive({ name: '', feeling: '' })
const { dirty, mark } = useDraft(() => form)
watch([open, () => props.bond], () => {
  Object.assign(form, { name: props.bond?.name ?? '', feeling: props.bond?.feeling ?? '' })
  mark()
}, { immediate: true })

function save(): void {
  emit('save', form.name.trim(), form.feeling.trim())
  open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.bond.title')" :dirty="dirty" @save="save">
    <div class="form" data-set="bond">
      <p v-if="bond">{{ formatDateTime(new Date(bond.at)) }}</p>
      <p v-if="bond?.past?.length">{{ t('chat.bond.before') }} {{ bond.past.map(p => p.name).join(' → ') }}</p>
      <TextField v-model="form.name" :label="t('chat.bond.name')" />
      <TextField v-model="form.feeling" multiline :rows="5" :label="t('chat.bond.feeling')" />
      <p>{{ t('chat.bond.hint') }}</p>
      <PromptLink text="chat.bond.ask" :chat-id="chatId" />
    </div>
    <template #actions>
      <div class="btns">
        <GlassButton v-if="aiReady" variant="ghost" :disabled="busy || dirty" data-act="ask" @click="$emit('ask')">{{ busy ? t('chat.bond.working') : t('chat.bond.run') }}</GlassButton>
        <GlassButton block :disabled="!dirty" @click="save">{{ t('common.save') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; }
  p { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .btns { display: flex; gap: 10px; }
}
</style>
