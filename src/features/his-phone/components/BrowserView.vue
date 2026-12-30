<script setup lang="ts">
// 他的瀏覽紀錄：搜尋和看過的網頁。
import { GlassCard, Icon } from '@/ui'
import { useWhen } from '../composables/useWhen'
import type { Visit } from '../types'

defineProps<{ items: Visit[] }>()
const when = useWhen()
</script>

<template>
  <GlassCard radius="card" pad="4px 16px">
    <div v-for="v in items" :key="v.id" class="row" data-part="list-row" :data-kind="v.kind">
      <Icon :name="v.kind === 'search' ? 'search' : 'globe'" :size="17" class="ic" />
      <span class="text">{{ v.text }}</span>
      <span class="time">{{ when(v.at) }}</span>
    </div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .row { min-height: 52px; display: flex; align-items: center; gap: 12px; }
  .row + .row { border-top: 1px solid var(--hairline); }
  .ic { opacity: 0.7; flex: none; }
  .text { flex: 1; min-width: 0; font-size: 13.5px; line-height: 1.5; }
  .time { font-size: 10.5px; opacity: 0.6; flex: none; }
}
</style>
