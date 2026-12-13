<script setup lang="ts">
// 搜尋分類：選中的字比較大、下面有一條粉色光。
import { useI18n } from '@/core/i18n'
import type { SearchCat } from '../types'
const model = defineModel<SearchCat>({ required: true })
const { t } = useI18n()
const CATS: SearchCat[] = ['all', 'songs', 'playlists', 'albums', 'artists', 'together']
</script>

<template>
  <nav class="cats" :aria-label="t('music.cats.label')" data-part="tabs">
    <button
      v-for="c in CATS" :key="c" type="button" class="cat" :aria-pressed="model === c"
      :data-state="model === c ? 'on' : 'off'" @click="model = c"
    >
      {{ t(`music.cats.${c}`) }}<span v-if="model === c" class="line" aria-hidden="true" />
    </button>
  </nav>
</template>

<style scoped>
@layer features {
  .cats { margin-top: 10px; display: flex; justify-content: space-between; flex: none; }
  .cat { position: relative; height: 36px; padding: 0 2px; font-size: 14px; color: inherit; opacity: 0.6; }
  .cat[data-state='on'] { font-size: 15px; font-weight: var(--weight-regular); opacity: 1; }
  .line { position: absolute; left: 20%; right: 20%; bottom: 2px; height: 3px; border-radius: 2px; background: var(--accent); box-shadow: var(--accent-glow); }
}
</style>
