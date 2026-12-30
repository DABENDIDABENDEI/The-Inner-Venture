<script setup lang="ts">
// 他的備忘錄：置頂的那則通常跟你有關。點一則展開全文。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { GlassCard, Icon } from '@/ui'
import { useWhen } from '../composables/useWhen'
import type { Memo } from '../types'

defineProps<{ items: Memo[] }>()
const { t } = useI18n()
const when = useWhen()
const openId = ref<string>()
</script>

<template>
  <div class="list">
    <GlassCard v-for="m in items" :key="m.id" as="button" radius="card" pad="14px 16px" class="memo" :aria-expanded="openId === m.id" @click="openId = openId === m.id ? undefined : m.id">
      <span class="head">
        <Icon v-if="m.pinned" name="star" :size="13" class="pin" :aria-label="t('his-phone.pinned')" />
        <span class="title">{{ m.title }}</span>
        <span class="date">{{ m.at ? when(m.at) : m.date }}</span>
      </span>
      <span v-if="m.body" class="body" :data-open="openId === m.id || undefined">{{ m.body }}</span>
    </GlassCard>
  </div>
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; gap: 10px; }
  .memo { width: 100%; display: flex; flex-direction: column; gap: 6px; text-align: left; color: inherit; }
  .head { display: flex; align-items: center; gap: 6px; }
  .pin { color: var(--accent); }
  .title { flex: 1; font-size: 15px; letter-spacing: 1px; }
  .date { font-size: 10.5px; opacity: 0.6; }
  .body { font-size: 12.5px; line-height: 1.75; opacity: 0.85; white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .body[data-open] { -webkit-line-clamp: unset; display: block; }
}
</style>
