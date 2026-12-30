<script setup lang="ts">
// 他手機裡的一個 app（備忘錄、相簿、聊天、瀏覽紀錄）。沒解鎖就送回鎖屏。
import { computed, onMounted, watch, type Component } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState, useBack } from '@/ui'
import MemoView from '../components/MemoView.vue'
import AlbumView from '../components/AlbumView.vue'
import ChatsView from '../components/ChatsView.vue'
import BrowserView from '../components/BrowserView.vue'
import PhoneStatus from '../components/PhoneStatus.vue'
import { openedPhone } from '../composables/useUnlock'
import type { HisPhoneRepo } from '../data/repo'
import { busy, failures, phoneRepo, refreshPhone } from '../logic/refresh'
import type { HisAppId } from '../types'

const VIEWS: Record<HisAppId, Component> = { memo: MemoView, album: AlbumView, chats: ChatsView, browser: BrowserView }
const { t } = useI18n()
const route = useRoute()
const back = useBack(() => '/app/his-phone/home')
/** 拿著誰的手機：進來時就定下來。 */
const owner = openedPhone.value
const id = computed<HisAppId>(() => (String(route.query.id) in VIEWS ? String(route.query.id) as HisAppId : 'memo'))
const { data, loading, error, reload, refresh } = useRepoQuery('his-phone', (r: HisPhoneRepo) => r.app(owner, id.value))
const look = async (): Promise<void> => { await (await phoneRepo()).looked(owner, id.value) }

onMounted(() => { void (owner ? look() : back()) })
watch(() => busy[owner], async (now) => {
  if (now) return
  await refresh()
  await look()
})
</script>

<template>
  <AppScreen :screen="`his-phone-${id}`" feature="his-phone" :title="t(`his-phone.apps.${id}`)" back-to="/app/his-phone/home">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <PhoneStatus v-if="busy[owner] || failures[owner]" class="status" :busy="!!busy[owner]" :failure="failures[owner]" @refresh="refreshPhone(owner)" />
      <EmptyState v-if="data && !data.length" :text="t('common.empty')" />
      <component :is="VIEWS[id]" v-else-if="data" :items="data" />
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .status { margin: 0 0 12px; }
}
</style>
