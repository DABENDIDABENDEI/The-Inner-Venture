<script setup lang="ts">
// 拿著他的手機：先看到鎖屏，解鎖後是他的桌面。拿起來時太久沒更新，內容會自己更新。
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { callMe, meFor } from '@/core/identity'
import { AsyncBlock, EmptyState, showToast, useBack } from '@/ui'
import HisHome from '../components/HisHome.vue'
import LockView from '../components/LockView.vue'
import PhoneFrame from '../components/PhoneFrame.vue'
import PhoneSheet from '../components/PhoneSheet.vue'
import PhoneStatus from '../components/PhoneStatus.vue'
import { useFind } from '../composables/useFind'
import { lookOf, usePhone } from '../composables/usePhone'
import { useUnlock } from '../composables/useUnlock'
import { busy, failures, phoneRepo, refreshIfDue, refreshPhone } from '../logic/refresh'
import { begin, hold, letGo } from '../logic/session'
import type { HisAppId, Notice } from '../types'

const { t } = useI18n()
const router = useRouter()
const id = String(useRoute().query.with ?? '')
const leave = useBack(() => '/app/his-phone/home')
const { held, loading, error, load } = usePhone(id)
const find = useFind(id, load)
const asking = ref(false)
const sheet = ref(false)
const user = ref('')
let going: Notice | undefined

const openApp = (app: HisAppId, item?: string): void => { void router.push({ ...featureRoute('his-phone', 'app', { with: id, id: app, ...(item ? { item } : {}) }), state: { deep: 1 } }) }
async function opened(solved: boolean): Promise<void> {
  begin(id)
  asking.value = false
  await (await phoneRepo()).opened(id)
  const { lock } = held.value?.info ?? {}
  if (solved && lock?.open) await find('lock', t('his-phone.seen.code', { text: lock.open }), lock.open)
  const to = going
  going = undefined
  if (to) openApp(to.app, to.item)
}
const { unlocked, code, wrong, misses, press, open, lock } = useUnlock(id, (solved) => { void opened(solved) })
function tap(notice?: Notice): void {
  going = notice
  if (!held.value?.info.lock) open()
}
function back(): void {
  if (asking.value) { asking.value = false; going = undefined; return }
  lock()
  void leave()
}
/** 桌面和鎖屏上看得到進度；不在這一頁時用提示說結果。 */
async function refresh(): Promise<void> {
  await refreshPhone(id)
  const failure = failures[id]
  showToast(t(failure ? `his-phone.failure.${failure}` : 'his-phone.refreshed'), failure ? 'error' : undefined)
}
async function act(run: (repo: Awaited<ReturnType<typeof phoneRepo>>) => Promise<unknown>): Promise<void> {
  try { await run(await phoneRepo()); await load() } catch { showToast(t('common.error'), 'error') }
}

onMounted(async () => {
  hold()
  if (!id) return router.replace('/app/his-phone/home')
  if (unlocked.value) begin(id)
  user.value = callMe(await meFor({ characterId: id }))
  await refreshIfDue(id)
})
onUnmounted(letGo)
</script>

<template>
  <PhoneFrame :id="id" screen="his-phone" :look="held?.phone.look ?? lookOf(id)" :dim="asking && !unlocked" :clock="unlocked" :back-label="t('his-phone.putDown')" :data-state="unlocked ? 'open' : 'locked'" @back="back" @more="sheet = true">
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!held" :text="t('common.person.none')" />
      <HisHome v-else-if="unlocked" :phone="held.phone" :since="held.since" :user="user" @open="openApp" @refresh="refresh" />
      <LockView v-else v-model:asking="asking" :info="held.info" :code="code" :wrong="wrong" :misses="misses" @press="press" @open="tap">
        <PhoneStatus v-if="busy[id] || failures[id]" :busy="!!busy[id]" :failure="failures[id]" @refresh="refresh" />
      </LockView>
    </AsyncBlock>
  </PhoneFrame>
  <PhoneSheet
    v-if="held" v-model:open="sheet" :owner="held.owner" :phone="held.phone" :busy="!!busy[id]" :unlocked="unlocked" @refresh="refresh" @lock="lock"
    @every="act((r) => r.setEvery(id, $event))" @catch="act((r) => r.setCatch(id, $event))" @clear="act((r) => r.clear(id))"
  />
</template>
