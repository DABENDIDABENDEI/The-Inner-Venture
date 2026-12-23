<script setup lang="ts">
// 他手機裡的一個 app（備忘錄、相簿、聊天、瀏覽紀錄）。沒解鎖就送回鎖屏。
import { computed, onMounted, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState } from '@/ui'
import MemoView from '../components/MemoView.vue'
import AlbumView from '../components/AlbumView.vue'
import ChatsView from '../components/ChatsView.vue'
import BrowserView from '../components/BrowserView.vue'
import { openedPhone } from '../composables/useUnlock'
import type { HisPhoneRepo } from '../data/repo'
import type { HisAppId } from '../types'

const VIEWS: Record<HisAppId, Component> = { memo: MemoView, album: AlbumView, chats: ChatsView, browser: BrowserView }
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
/** 拿著誰的手機：進來時就定下來。 */
const owner = openedPhone.value
const id = computed<HisAppId>(() => (String(route.query.id) in VIEWS ? String(route.query.id) as HisAppId : 'memo'))
const { data, loading, error, reload } = useRepoQuery('his-phone', (r: HisPhoneRepo) => r.app(owner, id.value))

onMounted(() => { if (!owner) router.replace(featureRoute('his-phone')) })
</script>

<template>
  <AppScreen :screen="`his-phone-${id}`" feature="his-phone" :title="t(`his-phone.apps.${id}`)" back-to="/app/his-phone/home">
    <p class="lead">{{ t(`his-phone.leads.${id}`) }}</p>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="data && !data.length" :text="t('his-phone.empty')" />
      <component :is="VIEWS[id]" v-else-if="data" :items="data" />
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { font-size: 12px; opacity: 0.7; margin: -4px 4px 14px; letter-spacing: 1px; }
}
</style>
