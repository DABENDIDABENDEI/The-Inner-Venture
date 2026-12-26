<script setup lang="ts">
// 他記得的事：自己寫，或讓 AI 從聊天整理。打字就會存，不用按保存。
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, TextField } from '@/ui'
import PromptLink from './PromptLink.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ chatId: string; text: string; thinking: boolean }>()
defineEmits<{ type: [text: string]; organize: [] }>()
const { t } = useI18n()
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.memory.title')">
    <TextField :model-value="text" multiline :rows="8" :label="t('chat.memory.label')" :placeholder="t('chat.memory.placeholder')" @update:model-value="$emit('type', $event)" />
    <p v-if="!aiReady" class="hint">{{ t('chat.memory.needApi') }}</p>
    <PromptLink text="chat.memory.system" :chat-id="chatId" />
    <template v-if="aiReady" #actions>
      <GlassButton block :disabled="thinking" @click="$emit('organize')">{{ thinking ? t('chat.memory.working') : t('chat.memory.run') }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .hint { margin-top: 10px; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
}
</style>
