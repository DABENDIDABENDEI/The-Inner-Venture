<script setup lang="ts">
// 誰來過：新的在上面，點一位去他的主頁。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, EmptyState } from '@/ui'
import { personRoute } from '../logic/look'
import { timeText } from '../logic/time'
import type { SpaceHome } from '../types'
import Face from './Face.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ home: SpaceHome; now: number }>()
const { t } = useI18n()
const came = computed(() => props.home.visits.filter((v) => v.at <= props.now))
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('space.visitors')">
    <p class="sum">{{ t('space.visitorsN', { n: home.visitors }) }}</p>
    <EmptyState v-if="!came.length" :text="t('space.nobodyCame')" />
    <div class="list">
      <component :is="personRoute(v) ? 'RouterLink' : 'span'" v-for="(v, i) in came" :key="i" :to="personRoute(v)" class="row">
        <Face :who="v.who" :by="v" :size="40" still /><span class="name">{{ v.who.name }}</span><span class="time">{{ timeText(v, now) }}</span>
      </component>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .sum { margin: -4px 0 10px; font-size: 12.5px; opacity: 0.85; }
  .list { display: flex; flex-direction: column; padding-bottom: 8px; }
  .row { min-height: 56px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid var(--hairline); color: inherit; text-decoration: none; }
  .name { flex: 1; min-width: 0; font-size: 14.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .time { flex: none; font-size: 12px; opacity: 0.8; }
}
</style>
