<script setup lang="ts">
// 主畫面的照片牆：六格小圖＋總張數。拉成整排（4x2）時放八格。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery, type WidgetSize } from '@/core/feature'
import { GlassCard, Icon } from '@/ui'
import PhotoTile from '../components/PhotoTile.vue'
import type { PhotoRepo } from '../data/repo'

const props = defineProps<{ size?: WidgetSize }>()
const wide = computed(() => props.size === '4x2')
const { t } = useI18n()
const { data } = useRepoQuery('photo-wall', (r: PhotoRepo) => r.list())
</script>

<template>
  <RouterLink :to="featureRoute('photo-wall')" class="link">
    <GlassCard class="w" pad="12px" radius="card" :aria-label="t('photo-wall.widget.label', { n: data?.length ?? 0 })">
      <div class="grid" :class="{ wide }" aria-hidden="true">
        <span v-for="p in (data ?? []).slice(0, wide ? 8 : 6)" :key="p.id" class="cell"><PhotoTile :tone="p.tone" :src="p.src" /></span>
      </div>
      <div class="foot" data-part="widget-label"><span>{{ t('photo-wall.widget.title', { n: data?.length ?? 0 }) }}</span><Icon name="photo" :size="16" /></div>
    </GlassCard>
  </RouterLink>
</template>

<style scoped>
@layer features {
  .link { display: block; color: inherit; text-decoration: none; }
  .w { height: var(--square-height, 168px); display: flex; flex-direction: column; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; flex: 1; min-height: 0; grid-template-rows: repeat(2, minmax(0, 1fr)); }
  .grid.wide { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .cell { min-height: 0; }
  .cell :deep(.ph) { box-shadow: none; }
  .foot { margin-top: 6px; display: flex; align-items: center; justify-content: space-between; padding: 0 2px; font-size: 11px; letter-spacing: 1px; }
}
</style>
