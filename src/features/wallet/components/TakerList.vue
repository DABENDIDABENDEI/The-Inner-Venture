<script setup lang="ts">
// 群紅包誰領到多少，人多的時候在裡面捲動。
import { computed } from 'vue'
import { formatDateTime, useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { Face } from '../composables/useWallet'
import { luckiest, partsOf, taken, yuan } from '../logic/deals'
import type { Deal } from '../types'

const props = defineProps<{ deal: Deal; now: number; faceOf: (id: string) => Face }>()
const { t } = useI18n()
const rows = computed(() => taken(props.deal, props.now).map((x) => ({ ...x, face: props.faceOf(x.who) })))
const best = computed(() => luckiest(props.deal, props.now))
</script>

<template>
  <section>
    <p class="count">{{ t('wallet.open.got', { parts: partsOf(deal), n: rows.length }) }}</p>
    <ul class="takers">
      <li v-for="x in rows" :key="x.who">
        <AvatarBlob class="face" :seed="x.face.seed" :asset-id="x.face.avatarId" :size="36" shape="round" />
        <span><b>{{ x.face.name }}</b><small>{{ formatDateTime(new Date(x.at)) }}</small></span>
        <span class="got"><b>{{ t('wallet.money', { n: yuan(x.cents) }) }}</b><small v-if="x.who === best" class="best">{{ t('wallet.open.best') }}</small></span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
@layer features {
  section { align-self: stretch; margin-top: 14px; text-align: start; }
  .count { padding-bottom: 7px; border-bottom: 2px dashed color-mix(in srgb, var(--tint-act) 40%, transparent); font-size: 13px; }
  .takers { max-height: 216px; margin: 0; padding: 3px 2px 0; list-style: none; overflow-y: auto; scrollbar-width: none; }
  li { display: flex; align-items: center; gap: 10px; padding: 7px 0; }
  .face { flex: none; border: 0; box-shadow: 0 0 0 2px var(--w-line); }
  li > span { min-width: 0; display: grid; gap: 1px; }
  li > span:nth-child(2) { flex: 1; }
  b { font-size: 14.500px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  small { font-size: 11.500px; color: var(--w-soft); white-space: nowrap; }
  .got { justify-items: end; font-variant-numeric: tabular-nums; }
  .best { color: var(--tint-act); }
}
</style>
