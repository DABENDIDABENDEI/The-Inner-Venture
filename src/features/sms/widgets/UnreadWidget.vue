<script setup lang="ts">
// 主畫面的未讀短信：最多三則。拉成方塊（2x2）時只留最新兩則、不顯示名字和時間。
import { computed, onUnmounted } from 'vue'
import { on } from '@/core/events'
import { useI18n, formatTime } from '@/core/i18n'
import { useRepoQuery, featureRoute, type WidgetSize } from '@/core/feature'
import { GlassCard, AsyncBlock } from '@/ui'
import type { SmsRepo } from '../data/repo'
import type { SmsThread } from '../types'

const props = defineProps<{ size?: WidgetSize }>()
const small = computed(() => props.size === '2x2')
const { t } = useI18n()
const { data, loading, error, reload, refresh } = useRepoQuery<SmsRepo, SmsThread[]>('sms', (r) => r.listThreads())
onUnmounted(on('sms:changed', () => { void refresh() }))
const unread = computed(() => (data.value ?? []).filter((x) => !x.blockedAt && x.unread))
const total = computed(() => unread.value.reduce((n, x) => n + x.unread, 0))
</script>

<template>
  <GlassCard class="w" :class="{ small }" :aria-label="t('sms.widget.title')" pad="14px 18px 16px">
    <RouterLink :to="featureRoute('sms', 'home', { tab: 'unread' })" class="head">
      <span class="title">{{ t('sms.widget.title') }}</span>
      <span class="serif count">{{ t('sms.widget.count', { n: total }) }}</span>
    </RouterLink>
    <AsyncBlock :loading="loading" :error="error" :empty="!unread.length" :empty-text="t('sms.widget.empty')" @retry="reload">
      <div class="list">
        <RouterLink v-for="m in unread.slice(0, small ? 2 : 3)" :key="m.id" :to="featureRoute('sms', 'thread', { id: m.id })" class="item">
          <div class="who">{{ m.name }} · {{ formatTime(new Date(m.at)) }}</div>
          <div class="bubble" data-part="bubble" data-role="char">{{ m.last }}</div>
        </RouterLink>
      </div>
    </AsyncBlock>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .head { display: flex; align-items: baseline; justify-content: space-between; color: inherit; text-decoration: none; }
  .title { font-size: 14px; letter-spacing: 2px; }
  .count { font-size: 14px; opacity: 0.9; }
  .list { margin-top: 8px; display: flex; flex-direction: column; gap: 8px; }
  .item { color: inherit; text-decoration: none; }
  .who { font-size: 10.5px; line-height: 1.5; opacity: 0.8; padding-left: 4px; }
  .bubble {
    display: inline-block; max-width: 100%; padding: 8px 14px; border: 1px solid var(--bubble-border); border-radius: 16px 16px 16px 4px;
    background: var(--bubble-bg); box-shadow: var(--bubble-glow); font-size: 13px; line-height: 1.5;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .small { height: var(--square-height, 168px); overflow: hidden; }
  .small .title { letter-spacing: 1px; }
  .small .who { display: none; }
  .small .bubble { display: block; width: fit-content; padding: 6px 12px; font-size: 12.5px; }
  @container desktop-pages (max-height: 705px) {
    .list { margin-top: 4px; gap: 4px; }
    .bubble { display: block; width: fit-content; padding-block: 4px; }
  }
  @container desktop-pages (max-height: 530px) {
    .item { display: flex; align-items: center; gap: 6px; }
    .who { flex: none; }
    .bubble { padding: 5px 10px; }
  }
  @container desktop-pages (max-height: 420px) and (min-width: 450px) {
    .item { display: block; }
  }
}
</style>
