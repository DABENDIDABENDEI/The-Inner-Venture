<script setup lang="ts">
// 他收藏的你說過的話；點一則可以帶去聊天問他。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { useWhen } from '../composables/useWhen'
import type { KeptLine } from '../types'
import AppPage from './AppPage.vue'
import AskButton from './AskButton.vue'

const props = defineProps<{ lines: KeptLine[] }>()
const { t } = useI18n()
const when = useWhen()
const at = ref(0)
const picked = computed(() => props.lines[at.value] ?? props.lines[0])
</script>

<template>
  <AppPage :title="t('his-phone.chats.kept')">
    <div class="kept">
      <button v-for="(l, i) in lines" :key="`${l.at}-${i}`" type="button" :aria-pressed="picked === l" @click="at = i">
        <span class="said">{{ l.text }}</span>
        <span class="from">{{ [l.group, when(l.at)].filter(Boolean).join(' · ') }}</span>
      </button>
    </div>
    <template #foot><AskButton :title="t('his-phone.chats.kept')" :note="picked.text" :text="t('his-phone.ask.kept', { text: picked.text })" /></template>
  </AppPage>
</template>

<style scoped>
@layer features {
  .kept { display: grid; gap: 12px; }
  .kept button { padding: 16px 18px; display: grid; gap: 8px; text-align: start; color: inherit; border-radius: 18px; background: var(--his-card); border: 1.5px solid transparent; }
  .kept button[aria-pressed=true] { border-color: var(--his-accent); }
  .said { font-size: 16.5px; line-height: 1.6; white-space: pre-line; overflow-wrap: anywhere; }
  .from { font-size: 12.5px; color: rgb(var(--his-text-rgb) / 0.55); }
}
</style>
