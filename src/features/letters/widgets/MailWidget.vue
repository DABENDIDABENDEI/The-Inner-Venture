<script setup lang="ts">
// 主畫面的信箱：先看沒拆的，再看路上的，都沒有就是最近的一封。點信封看那封信，點文字看信箱。
import { computed } from 'vue'
import { featureRoute, type WidgetSize } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GlassCard } from '@/ui'
import EnvelopeArt from '../components/EnvelopeArt.vue'
import { useLetters } from '../composables/useLetters'
import { leftOf } from '../logic/when'

defineProps<{ size?: WidgetSize }>()
const { t } = useI18n()
const { letters, people } = useLetters()
const inbox = computed(() => letters.value.filter((x) => x.to === 'me'))
const fresh = computed(() => inbox.value.filter((x) => x.delivered && !x.openedAt))
const way = computed(() => inbox.value.filter((x) => !x.delivered).sort((a, b) => a.arriveAt - b.arriveAt))
const top = computed(() => fresh.value[0] ?? way.value[0] ?? letters.value[0])
const line = computed(() => {
  if (fresh.value.length) return t('letters.widget.fresh', { n: fresh.value.length })
  if (!way.value.length) return t('letters.widget.none')
  const { unit, n } = leftOf(way.value[0].arriveAt)
  return t(`letters.left.${unit}`, { n })
})
</script>

<template>
  <GlassCard class="w" :data-size="size" pad="0">
    <div class="in" :data-new="fresh.length || undefined">
      <RouterLink v-if="top" class="pic" :to="featureRoute('letters', 'letter', { id: top.id })" :aria-label="t('letters.open', { name: people(top).from })"><EnvelopeArt v-bind="people(top)" :writer="top.from" :envelope="top.envelope" :stamp="top.stamp" :at="top.writtenAt" /></RouterLink>
      <RouterLink class="text" :to="featureRoute('letters', 'home')"><b>{{ t('letters.name') }}</b><span>{{ line }}</span></RouterLink>
    </div>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .w { height: var(--square-height, 168px); overflow: hidden; }
  .w[data-size='4x1'] { height: var(--strip-height, 74px); }
  .in { height: 100%; padding: 15px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; gap: 8px; }
  a { color: inherit; text-decoration: none; }
  .pic { height: 58%; aspect-ratio: 1.6; max-width: 100%; rotate: -3deg; }
  .text { width: 100%; min-width: 0; display: grid; gap: 1px; text-align: center; font-size: 11.5px; line-height: 1.4; color: var(--text-soft); }
  .text > * { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  b { font-size: 13.5px; font-weight: 500; color: var(--text); }
  [data-new] .text span { color: var(--accent); }
  [data-size='4x1'] .in { flex-direction: row; justify-content: flex-start; gap: 16px; padding: 10px 18px; }
  [data-size='4x1'] .pic { width: auto; height: 100%; aspect-ratio: 1.6; flex: none; }
  [data-size='4x1'] .text { text-align: start; }
}
</style>
