<script setup lang="ts">
// 依路由載入功能的畫面；功能關閉、依賴沒開、畫面不存在時顯示一行說明，不報錯。
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { getFeature, isEnabled, missingRequirements } from '@/core/feature'
import { useI18n, joined } from '@/core/i18n'
import { AppScreen, EmptyState } from '@/ui'
import { loadedScreen, openScreen } from '../router/loadedScreens'
import PendingScreen from './PendingScreen.vue'

const route = useRoute()
const { t } = useI18n()
const feature = computed(() => getFeature(String(route.params.feature)))
const screenId = computed(() => String(route.params.screen || 'home'))
const missing = computed(() => (feature.value ? missingRequirements(feature.value.id) : []))
const problem = computed(() => {
  if (!feature.value || !isEnabled(feature.value.id)) return t('common.featureOff')
  if (missing.value.length) return t('common.requiresMissing', { deps: joined(missing.value.map((id) => t(getFeature(id)?.name ?? id))) })
  if (!feature.value.screens?.[screenId.value]) return t('common.featureOff')
  return ''
})
const Screen = computed(() => {
  const loader = feature.value?.screens?.[screenId.value]
  if (!loader) return null
  return loadedScreen(loader) ?? defineAsyncComponent({ loader: () => openScreen(loader), loadingComponent: PendingScreen, errorComponent: PendingScreen })
})
</script>

<template>
  <AppScreen v-if="problem" screen="unavailable" :title="feature ? t(feature.name) : ''">
    <EmptyState :text="problem" />
  </AppScreen>
  <component :is="Screen" v-else :key="route.fullPath" />
</template>
