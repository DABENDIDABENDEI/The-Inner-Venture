<script setup lang="ts">
// AI 幫忙寫：說一個想法，補上空白或整張重寫。只填進表單，看過再保存。
import { ref } from 'vue'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField, showToast } from '@/ui'
import { writeDraft, type Draft } from '../logic/draft'
import type { CardInput } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ card: CardInput }>()
const emit = defineEmits<{ draft: [draft: Draft] }>()
const { t } = useI18n()
const idea = ref('')
const busy = ref(false)

async function run(onlyBlank: boolean): Promise<void> {
  busy.value = true
  try {
    emit('draft', await writeDraft(props.card, idea.value, onlyBlank))
    open.value = false
    showToast(t('character.draft.done'))
  } catch (err) {
    console.warn('[character] draft failed', err)
    showToast(t('character.draft.failed'), 'error')
  } finally { busy.value = false }
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('character.draft.title')">
    <TextField v-model="idea" multiline :rows="4" :label="t('character.draft.label')" :placeholder="t('character.draft.placeholder')" />
    <p class="hint">{{ aiReady ? t('character.draft.hint') : t('character.draft.needApi') }} <RouterLink v-if="!aiReady" to="/settings/api">{{ t('character.draft.setup') }}</RouterLink></p>
    <template #actions>
      <div class="btns">
        <GlassButton variant="ghost" block :disabled="busy || !aiReady" @click="run(false)">{{ t('character.draft.rewrite') }}</GlassButton>
        <GlassButton block :disabled="busy || !aiReady" @click="run(true)">{{ busy ? t('character.draft.working') : t('character.draft.fill') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .hint { margin: 10px 0; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .hint a { color: inherit; }
  .btns { display: flex; gap: 10px; }
}
</style>
