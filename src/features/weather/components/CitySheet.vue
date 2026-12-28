<script setup lang="ts">
// 選城市：定位、搜尋、選過的和常用的。
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, Icon, TextField } from '@/ui'
import { useCityPick } from '../composables/useCityPick'
import { useCitySearch } from '../composables/useCitySearch'
import type { Place } from '../types'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ pick: [] }>()
const { t } = useI18n()
const { query, found, searching, offline, none } = useCitySearch()
const { saved, common, locating, choose, forget, locate } = useCityPick(open, query, () => emit('pick'))
const nameOf = (p: Place): string => p.name || t('weather.here')
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('weather.city.title')">
    <div class="pick" data-part="city-sheet">
      <TextField v-model="query" type="search" :label="t('weather.city.search')" :placeholder="t('weather.city.placeholder')" />
      <template v-if="query.trim()">
        <p class="label">{{ t('weather.city.results') }}</p>
        <p v-if="offline" class="hint" role="alert">{{ t('weather.city.offline') }}</p>
        <button v-for="p in found" :key="p.id" type="button" class="row" data-part="list-row" :data-place="p.id" @click="choose(p)">
          <span class="name">{{ nameOf(p) }}</span><span class="area">{{ p.area }}</span>
        </button>
        <p v-if="searching" class="hint">{{ t('common.loading') }}</p>
        <p v-else-if="none && !offline" class="hint">{{ t('weather.city.none') }}</p>
      </template>
      <template v-else>
        <GlassButton variant="ghost" block :disabled="locating" data-role="locate" @click="locate">
          <Icon name="map-pin" :size="16" />{{ t(locating ? 'weather.city.locating' : 'weather.city.locate') }}
        </GlassButton>
        <template v-if="saved.length">
          <p class="label">{{ t('weather.city.saved') }}</p>
          <div v-for="(p, i) in saved" :key="p.id" class="row" data-part="list-row" :data-state="i ? undefined : 'on'">
            <button type="button" class="main" :aria-current="!i" @click="choose(p)">
              <Icon v-if="p.here" name="map-pin" :size="15" /><span class="name">{{ nameOf(p) }}</span><span class="area">{{ p.area }}</span>
              <Icon v-if="!i" name="check" :size="16" />
            </button>
            <button type="button" class="drop" :aria-label="t('weather.city.remove', { name: nameOf(p) })" @click="forget(p.id)"><Icon name="close" :size="15" /></button>
          </div>
        </template>
        <p class="label">{{ t('weather.city.common') }}</p>
        <div class="chips"><button v-for="p in common" :key="p.id" type="button" class="chip" @click="choose(p)">{{ p.name }}</button></div>
      </template>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .pick { min-height: min(420px, 60vh); display: flex; flex-direction: column; gap: 8px; padding-bottom: 4px; }
  .label { margin-top: 8px; font-size: 12px; letter-spacing: 1px; opacity: 0.8; }
  .pick :deep(input::-webkit-search-cancel-button) { display: none; }
  .hint { padding: 6px 2px; font-size: 12.5px; line-height: 1.6; opacity: 0.8; }
  .row { width: 100%; min-height: 48px; flex: none; padding: 0 16px; border-radius: 16px; display: flex; align-items: center; gap: 10px; text-align: left; color: inherit; border: 1px solid var(--row-border); background: var(--row-bg); }
  .row[data-state='on'] { border-color: var(--accent); }
  .main { flex: 1; min-width: 0; min-height: 48px; display: flex; align-items: center; gap: 10px; text-align: left; color: inherit; }
  .name { flex: none; max-width: 60%; font-size: 14.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .area { flex: 1; min-width: 0; font-size: 12px; opacity: 0.7; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .drop { width: 40px; height: 44px; margin-right: -10px; flex: none; display: grid; place-items: center; color: inherit; opacity: 0.7; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { height: 38px; padding: 0 16px; border-radius: 19px; font-size: 13px; color: inherit; border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
}
</style>
