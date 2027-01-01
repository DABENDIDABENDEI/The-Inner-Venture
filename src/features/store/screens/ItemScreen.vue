<script setup lang="ts">
// 應用詳情：大圖示、介紹、有幾個頁面和組件、開關、打開。
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n, joined } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { AppScreen, EmptyState, GlassCard, ToggleSwitch } from '@/ui'
import AppTile from '../components/AppTile.vue'
import { useCatalog } from '../composables/useCatalog'

const { t } = useI18n()
const route = useRoute()
const { toApp, setOn, setLink } = useCatalog()
const app = computed(() => toApp(String(route.query.id ?? '')))
const on = computed({ get: () => !!app.value?.on, set: (v: boolean) => app.value && setOn(app.value.id, v) })
</script>

<template>
  <AppScreen screen="store-item" feature="store" :title="app?.name ?? t('store.title')" back-to="/app/store/home">
    <EmptyState v-if="!app" :text="t('store.missing')" />
    <template v-else>
      <div class="top">
        <AppTile :icon="app.icon" :size="92" />
        <span class="name serif">{{ app.name }}</span>
        <span class="blurb">{{ app.blurb }}</span>
        <RouterLink v-if="app.on" :to="featureRoute(app.id)" class="open">{{ t('store.open') }}</RouterLink>
      </div>
      <GlassCard radius="card" pad="6px var(--card-inset)" class="info">
        <div class="line"><span>{{ t('store.info.on') }}</span><ToggleSwitch v-model="on" :label="app.name" /></div>
        <div class="line"><span>{{ t('store.info.screens') }}</span><span class="val">{{ app.screens }}</span></div>
        <div class="line"><span>{{ t('store.info.widgets') }}</span><span class="val">{{ app.widgets }}</span></div>
        <div v-if="app.needs.length" class="line"><span>{{ t('store.info.needs') }}</span><span class="val">{{ joined(app.needs) }}</span></div>
        <div v-for="link in app.links" :key="link.id" class="line">
          <span>{{ t('store.info.link') }} · {{ link.label }}</span>
          <ToggleSwitch :model-value="link.on" :label="link.label" :disabled="!app.on" @update:model-value="setLink(app.id, link.id, $event)" />
        </div>
      </GlassCard>
      <p class="note">{{ t('store.offNote') }}</p>
    </template>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .top { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 0 22px; text-align: center; }
  .name { font-size: 28px; letter-spacing: 4px; margin-top: 6px; }
  .blurb { font-size: 13px; opacity: 0.85; max-width: 280px; line-height: 1.6; }
  .open {
    margin-top: 8px; height: 38px; padding: 0 30px; border-radius: 19px; line-height: 38px; font-size: 14px; letter-spacing: 2px;
    color: var(--pill-text); text-decoration: none; background: var(--pill-bg); box-shadow: var(--pill-glow);
  }
  .line { min-height: 50px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 14px; }
  .line + .line { border-top: 1px solid var(--hairline); }
  .val { opacity: 0.75; font-size: 13px; }
  .note { margin-top: 12px; font-size: 11.5px; opacity: 0.7; line-height: 1.6; padding: 0 6px; }
}
</style>
