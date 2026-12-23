<script setup lang="ts">
// 他的手機：上面挑一支拿起來；先看到鎖屏，有設密碼的要猜對才進得去他的桌面。
import { toRef } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState } from '@/ui'
import LockView from '../components/LockView.vue'
import HisHome from '../components/HisHome.vue'
import PhoneShelf from '../components/PhoneShelf.vue'
import { usePhones } from '../composables/usePhones'
import { useUnlock } from '../composables/useUnlock'

const { t } = useI18n()
const { phones, owner, name, info, loading, error, load, take } = usePhones()
const { unlocked, code, wrong, press, open, lock } = useUnlock(toRef(owner))
</script>

<template>
  <AppScreen screen="his-phone" feature="his-phone" :title="t('his-phone.title')" back-to="/">
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!info" :text="t('common.person.none')"><RouterLink :to="featureRoute('character', 'edit')">{{ t('common.person.write') }}</RouterLink></EmptyState>
      <template v-else>
        <PhoneShelf v-if="phones.length > 1" :phones="phones" :owner="owner" @take="take" />
        <p class="lead serif">{{ t('his-phone.lead', { name }) }}</p>
        <div class="frame" data-part="his-screen" :data-state="unlocked ? 'open' : 'locked'">
          <HisHome v-if="unlocked" @lock="lock" />
          <LockView v-else :key="owner" :info="info" :code="code" :wrong="wrong" @press="press" @open="open" />
        </div>
      </template>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { text-align: center; font-size: 15px; opacity: 0.75; margin-bottom: 12px; }
  .frame {
    height: 560px; border-radius: 36px; overflow: hidden; position: relative;
    border: 6px solid var(--his-frame); box-shadow: 0 0 0 1px var(--glass-border), 0 18px 40px rgb(var(--shadow-rgb) / 0.3);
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
