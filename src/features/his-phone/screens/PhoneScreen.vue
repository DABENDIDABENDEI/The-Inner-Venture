<script setup lang="ts">
// 他的手機：上面挑一支拿起來；先看到鎖屏，有設密碼的要猜對才進得去他的桌面。打開時太久沒更新，內容會自己更新。
import { ref, toRef } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState, GlassButton, Icon, showToast } from '@/ui'
import LockView from '../components/LockView.vue'
import HisHome from '../components/HisHome.vue'
import PhoneSheet from '../components/PhoneSheet.vue'
import PhoneShelf from '../components/PhoneShelf.vue'
import { usePhones } from '../composables/usePhones'
import { useUnlock } from '../composables/useUnlock'
import { busy, everyOf, failures, phoneRepo, refreshIfDue, refreshPhone } from '../logic/refresh'

const { t } = useI18n()
const { phones, owner, name, info, phone, loading, error, load, take, reread } = usePhones()
const { unlocked, code, wrong, misses, press, open, lock } = useUnlock(toRef(owner), (id) => { void pickUp(id) })
const sheet = ref(false)

async function pickUp(id: string): Promise<void> {
  await (await phoneRepo()).opened(id)
  await refreshIfDue(id)
}
/** 桌面上看得到進度；鎖著時用提示說。 */
async function refresh(): Promise<void> {
  const id = owner.value
  if (!id) return
  if (!unlocked.value) showToast(t('his-phone.updating'))
  await refreshPhone(id)
  if (unlocked.value) return
  const failure = failures[id]
  showToast(t(failure ? `his-phone.failure.${failure}` : 'his-phone.refreshed'), failure ? 'error' : undefined)
}
/** 角色可能換了密碼，鎖回去時重讀。 */
async function putBack(): Promise<void> {
  await reread()
  lock()
}
async function act(run: (id: string) => Promise<void>): Promise<void> {
  if (!owner.value) return
  await run(owner.value)
  await reread()
}
const setEvery = (hours: number): Promise<void> => act(async (id) => (await phoneRepo()).setEvery(id, hours))
const clear = (): Promise<void> => act(async (id) => (await phoneRepo()).clear(id))
</script>

<template>
  <AppScreen screen="his-phone" feature="his-phone" :title="t('his-phone.title')" back-to="/">
    <template #end>
      <GlassButton v-if="phone" variant="round" :aria-label="t('common.more')" data-act="more" @click="sheet = true"><Icon name="more" /></GlassButton>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!info || !phone" :text="t('common.person.none')"><RouterLink :to="featureRoute('character', 'edit')">{{ t('common.person.write') }}</RouterLink></EmptyState>
      <template v-else>
        <PhoneShelf v-if="phones.length > 1" :phones="phones" :owner="owner" @take="take" />
        <div class="frame" data-part="his-screen" :data-state="unlocked ? 'open' : 'locked'">
          <HisHome v-if="unlocked" :phone="phone" @lock="putBack" @refresh="refresh" />
          <LockView v-else :key="owner" :info="info" :code="code" :wrong="wrong" :misses="misses" @press="press" @open="open" />
        </div>
      </template>
    </AsyncBlock>
    <PhoneSheet v-if="phone" v-model:open="sheet" :name="name" :interval="everyOf(phone)" :busy="!!busy[phone.id]" @refresh="refresh" @every="setEvery" @clear="clear" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .frame {
    height: 560px; border-radius: 36px; overflow: hidden; position: relative;
    border: 6px solid var(--his-frame); box-shadow: 0 0 0 1px var(--glass-border), 0 18px 24px -16px rgb(var(--shadow-rgb) / 0.4);
    background: var(--his-lock);
  }
  .frame[data-state='open'] { background: var(--his-home); }
  /* 電腦：維持手機的比例，放在中間。 */
  @container phone (min-width: 700px) {
    .frame { width: 330px; height: clamp(390px, 100cqh - 132px, 640px); margin-inline: auto; }
    .shelf ~ .frame { height: clamp(390px, 100cqh - 222px, 640px); }
  }
}
</style>
