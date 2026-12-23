<script setup lang="ts">
// 應用商城：今日推薦、三個分頁（應用／美化包／即將推出）。應用的開關直接改功能註冊表。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, GlassCard, SegmentTabs } from '@/ui'
import AppTile from '../components/AppTile.vue'
import StoreAppRow from '../components/StoreAppRow.vue'
import PackCard from '../components/PackCard.vue'
import SoonRow from '../components/SoonRow.vue'
import { useCatalog } from '../composables/useCatalog'
import type { StoreRepo } from '../data/repo'
import type { StoreTab } from '../types'

const { t } = useI18n()
const { apps, toApp, setOn } = useCatalog()
const tab = ref<StoreTab>('apps')
const tabs = computed(() => (['apps', 'packs', 'soon'] as const).map((id) => ({ id, label: t(`store.tabs.${id}`) })))
const { data, loading, error, reload } = useRepoQuery('store', async (r: StoreRepo) => ({ featured: await r.featured(), packs: await r.packs(), soon: await r.soon() }))
const hero = computed(() => (data.value ? toApp(data.value.featured.featureId) : undefined))

async function wish(id: string): Promise<void> {
  const next = await (await loadRepo<StoreRepo>('store')).toggleWish(id)
  if (data.value) data.value = { ...data.value, soon: data.value.soon.map((x) => (x.id === id ? next : x)) }
}
</script>

<template>
  <AppScreen screen="store" feature="store" :title="t('store.title')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <template v-if="data">
        <RouterLink v-if="hero" :to="featureRoute('store', 'item', { id: hero.id })" class="hero-link">
          <GlassCard radius="card" pad="12px var(--card-inset)" class="hero" data-part="store-hero">
            <AppTile :icon="hero.icon" :size="42" />
            <span class="hero-text">
              <span class="hero-top"><span class="kicker">{{ t('store.today') }}</span><span class="hero-name">{{ hero.name }}</span></span>
              <span class="hero-line">{{ data.featured.line }}</span>
            </span>
          </GlassCard>
        </RouterLink>
        <SegmentTabs v-model="tab" :items="tabs" :label="t('store.tabsLabel')" class="tabs" />
        <template v-if="tab === 'apps'">
          <GlassCard radius="card" pad="6px var(--card-inset)" class="apps">
            <StoreAppRow v-for="a in apps" :key="a.id" :app="a" @toggle="setOn" />
          </GlassCard>
          <p class="note">{{ t('store.offNote') }}</p>
        </template>
        <div v-else-if="tab === 'packs'" class="packs">
          <PackCard v-for="p in data.packs" :key="p.id" :pack="p" />
        </div>
        <GlassCard v-else radius="card" pad="6px var(--card-inset)">
          <SoonRow v-for="s in data.soon" :key="s.id" :item="s" @wish="wish" />
        </GlassCard>
        <p class="foot serif">{{ t('store.whisper') }}</p>
      </template>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .hero-link { display: block; color: inherit; text-decoration: none; margin-bottom: 10px; }
  .hero { display: flex; align-items: center; gap: 12px; background: linear-gradient(135deg, var(--accent-soft), transparent 70%), var(--glass-bg); }
  .hero-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .hero-top { display: flex; align-items: baseline; gap: 8px; }
  .kicker { font-size: 10.5px; letter-spacing: 2px; opacity: 0.75; }
  .hero-name { font-size: 15px; letter-spacing: 1px; }
  .hero-line { font-size: 12px; opacity: 0.85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tabs { margin-bottom: var(--space-3); }
  .packs { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  /* 電腦：應用排兩欄。 */
  @container phone (min-width: 1000px) {
    .apps { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 48px; }
    .apps > :deep(:nth-child(2)) { border-top: 0; }
  }
  .note { margin-top: 12px; padding: 0 6px; font-size: 11.5px; line-height: 1.6; opacity: 0.7; }
  .foot { text-align: center; margin-top: 22px; opacity: 0.6; font-size: 14px; }
}
</style>
