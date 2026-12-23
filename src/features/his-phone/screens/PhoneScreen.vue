<script setup lang="ts">
// 他的手機：先看到他的鎖屏，猜對密碼才進得去他的桌面。
import { useI18n } from '@/core/i18n'
import { useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock } from '@/ui'
import LockView from '../components/LockView.vue'
import HisHome from '../components/HisHome.vue'
import { useUnlock } from '../composables/useUnlock'
import type { HisPhoneRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('his-phone', (r: HisPhoneRepo) => r.lock())
const { unlocked, code, wrong, press, lock } = useUnlock()
</script>

<template>
  <AppScreen screen="his-phone" feature="his-phone" :title="t('his-phone.title')" back-to="/">
    <p class="lead serif">{{ t('his-phone.lead') }}</p>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div v-if="data" class="frame" data-part="his-screen" :data-state="unlocked ? 'open' : 'locked'">
        <HisHome v-if="unlocked" @lock="lock" />
        <LockView v-else :info="data" :code="code" :wrong="wrong" @press="press" />
      </div>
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
  @container phone (min-width: 700px) { .frame { width: 330px; height: clamp(390px, 100cqh - 132px, 640px); margin-inline: auto; } }
}
</style>
