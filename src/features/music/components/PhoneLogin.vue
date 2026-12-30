<script setup lang="ts">
// 手機號登入的表單。
import { useI18n } from '@/core/i18n'
import { GlassButton, TextField } from '@/ui'
import { usePhoneLogin } from '../composables/usePhoneLogin'

const props = defineProps<{ busy: boolean; run: (what: () => Promise<void>, done?: boolean) => Promise<boolean> }>()
const { t } = useI18n()
const { area, phone, code, left, ready, send, enter } = usePhoneLogin(props.run)
</script>

<template>
  <form id="music-login" class="form" @submit.prevent="enter">
    <div class="line">
      <TextField v-model="area" class="area" type="tel" :label="t('music.login.area')" />
      <TextField v-model="phone" class="wide" type="tel" autocomplete="tel-national" :label="t('music.login.phoneLabel')" />
    </div>
    <div class="line">
      <TextField v-model="code" class="wide" keyboard="numeric" autocomplete="one-time-code" :label="t('music.login.codeLabel')" />
      <GlassButton variant="ghost" class="send" data-act="send-code" :disabled="busy || !ready || left > 0" @click="send">{{ left ? t('music.login.resend', { n: left }) : t('music.login.send') }}</GlassButton>
    </div>
  </form>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; }
  .line { display: flex; align-items: flex-end; gap: 10px; }
  .area { flex: none; width: 76px; }
  .wide { flex: 1; min-width: 0; }
  .send { flex: none; min-height: 44px; }
}
</style>
