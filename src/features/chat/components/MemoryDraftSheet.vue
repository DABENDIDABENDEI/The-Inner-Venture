<script setup lang="ts">
// AI 整理好的記憶：和現在的一起看，按「換成這份」才取代，關掉就什麼都不改。
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton } from '@/ui'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ draft: string; current: string }>()
const emit = defineEmits<{ accept: [] }>()
const { t } = useI18n()
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.memory.review')">
    <div class="parts">
      <section data-memory="draft"><h3>{{ t('chat.memory.new') }}</h3><p>{{ draft }}</p></section>
      <section v-if="current.trim()" data-memory="current"><h3>{{ t('chat.memory.now') }}</h3><p>{{ current }}</p></section>
    </div>
    <template #actions>
      <p v-if="current.trim()" class="hint">{{ t('chat.memory.replaceHint') }}</p>
      <div class="btns">
        <GlassButton variant="ghost" block data-action="keep" @click="open = false">{{ t(current.trim() ? 'chat.memory.keep' : 'chat.memory.skip') }}</GlassButton>
        <GlassButton block data-action="accept" @click="emit('accept')">{{ t(current.trim() ? 'chat.memory.replace' : 'chat.memory.use') }}</GlassButton>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .parts { display: flex; flex-direction: column; gap: 16px; padding-bottom: 8px; }
  h3 { margin-bottom: 6px; font-size: 13px; font-weight: var(--weight-regular); color: var(--text-soft); }
  .parts p { padding: 12px 16px; border: 1px solid var(--field-border, var(--ghost-border)); border-radius: 18px; background: var(--ghost-bg); font-size: 14px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
  [data-memory='current'] p { border-style: dashed; color: var(--text-soft); }
  .hint { margin-bottom: 10px; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .btns { display: flex; gap: 10px; }
}
</style>
