<script setup lang="ts">
// 畫面還在下載，或是載不到（有 error）。標題和返回鍵照常在，隨時可以離開。
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getFeature } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, LoadingState } from '@/ui'
import LoadFailed from '../components/LoadFailed.vue'

defineProps<{ error?: Error }>()
const { t } = useI18n()
const route = useRoute()
const title = computed(() => { const f = getFeature(String(route.params.feature)); return f ? t(f.name) : '' })
</script>

<template>
  <AppScreen screen="pending" :title="title">
    <LoadFailed v-if="error" />
    <LoadingState v-else />
  </AppScreen>
</template>
