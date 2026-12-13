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
    border: 6px solid rgba(20, 26, 50, 0.85); box-shadow: 0 0 0 1px var(--glass-border), 0 18px 40px rgba(20, 30, 70, 0.35);
    background: radial-gradient(circle at 30% 20%, #8FA6F0 0, transparent 55%), radial-gradient(circle at 80% 85%, #F2A8C8 0, transparent 50%), linear-gradient(180deg, #24305E, #121833);
  }
  .frame[data-state='open'] { background: radial-gradient(circle at 70% 25%, #C9D6FF 0, transparent 50%), linear-gradient(200deg, #3A4B8E, #161D3D); }
}
</style>
