<script setup lang="ts">
// 對話：第一句開場白、其他備選、說話方式的示例。
import { useI18n } from '@/core/i18n'
import { GlassButton, TextField } from '@/ui'
import type { CardForm } from '../composables/useCardEditor'

const form = defineModel<CardForm>('form', { required: true })
const { t } = useI18n()
</script>

<template>
  <TextField v-model="form.greeting" multiline :rows="3" :label="t('character.fields.greeting')" />
  <div v-for="(_, i) in form.greetings" :key="i" class="other">
    <TextField v-model="form.greetings[i]" multiline :rows="2" :label="t('character.fields.other', { n: i + 2 })" />
    <GlassButton variant="ghost" size="sm" @click="form.greetings.splice(i, 1)">{{ t('character.removeGreeting') }}</GlassButton>
  </div>
  <GlassButton variant="ghost" @click="form.greetings.push('')">{{ t('character.addGreeting') }}</GlassButton>
  <TextField v-model="form.examples" multiline :rows="5" :label="t('character.fields.examples')" :placeholder="t('character.examplesPh')" />
  <p class="hint">{{ t('character.namesHint') }}</p>
</template>

<style scoped>
@layer features {
  .other { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
  .other > :first-child { width: 100%; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
}
</style>
