<script setup lang="ts">
// 一個功能的完整說明：介紹、用法、常見問題，和前往那一頁的按鈕。
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton } from '@/ui'
import type { Topic } from '../../help/topics'
import FaqList from './FaqList.vue'

const topic = defineModel<Topic>()
const { t } = useI18n()
const router = useRouter()
const open = computed({ get: () => !!topic.value, set: (on) => { if (!on) topic.value = undefined } })
async function go(): Promise<void> {
  const to = topic.value?.to
  open.value = false
  if (to) await router.push(to)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="topic?.name">
    <div v-if="topic" class="topic">
      <p>{{ topic.intro }}</p>
      <ol><li v-for="tip in topic.tips" :key="tip">{{ tip }}</li></ol>
      <FaqList :items="topic.faq" class="list" />
    </div>
    <template v-if="topic?.to" #actions><GlassButton block @click="go">{{ t('shell.help.openPage', { name: topic.name }) }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .topic { --row-pad: 2px; display: flex; flex-direction: column; gap: 10px; font-size: 14px; line-height: 1.65; }
  ol { padding-left: 20px; list-style: decimal; display: flex; flex-direction: column; gap: 4px; color: var(--settings-muted); font-size: 13.5px; }
  .list { border-top: 1px solid var(--hairline); }
}
</style>
