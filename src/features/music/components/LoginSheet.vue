<script setup lang="ts">
// 登入網易雲音樂：掃碼、簡訊驗證碼，或貼上 Cookie。沒有自己的伺服器時，先說要去哪裡設定。
import { computed, ref, watch } from 'vue'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, SegPick, TextField } from '@/ui'
import { useLogin } from '../composables/useLogin'
import { usesServer } from '../data/settings'
import PhoneLogin from './PhoneLogin.vue'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ done: [] }>()
const { t } = useI18n()
const way = ref<'qr' | 'phone' | 'cookie'>('qr')
const cookie = ref('')
const ways = computed(() => (['qr', 'phone', 'cookie'] as const).map((v) => ({ v, label: t(`music.login.${v}`) })))
const active = computed(() => open.value && usesServer.value && way.value === 'qr')
const { state, image, error, busy, again, run, paste, saveQr } = useLogin(active, () => {
  open.value = false
  emit('done')
})
watch(open, () => { cookie.value = '' })
watch(way, () => { error.value = '' })
const message = computed(() => error.value || t(`music.login.${({ making: 'qrMaking', waiting: 'waiting', scanned: 'scanned', expired: 'expired', done: 'checking', failed: 'expired' } as const)[state.value]}`))
const stopped = computed(() => state.value === 'expired' || state.value === 'failed')
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('music.login.title')">
    <div v-if="!usesServer" class="box"><p class="hint">{{ t('music.login.needServer') }}</p></div>
    <div v-else class="box">
      <SegPick v-model="way" block :options="ways" :label="t('music.login.title')" />
      <template v-if="way === 'qr'">
        <div class="qr" :data-state="state">
          <img v-if="image" :src="image" :alt="t('music.login.qrAlt')">
          <GlassButton v-if="stopped" class="again" data-act="again" @click="again">{{ t('music.login.again') }}</GlassButton>
        </div>
        <p class="state" role="status" :class="{ bad: error }">{{ message }}</p>
        <template v-if="state === 'waiting'">
          <p class="hint">{{ t('music.login.samePhone') }}</p>
          <GlassButton variant="ghost" block @click="saveQr">{{ t('music.login.saveQr') }}</GlassButton>
        </template>
      </template>
      <PhoneLogin v-else-if="way === 'phone'" :busy="busy" :run="run" />
      <form v-else id="music-login" class="box" @submit.prevent="paste(cookie)">
        <TextField v-model="cookie" type="password" :label="t('music.login.cookieLabel')" :placeholder="t('music.login.cookiePlaceholder')" />
        <p class="hint">{{ t('music.login.cookieHint') }}</p>
      </form>
      <p v-if="error && way !== 'qr'" class="bad" role="alert">{{ error }}</p>
      <p class="hint note">{{ t('music.login.note') }}</p>
    </div>
    <template v-if="!usesServer" #actions><RouterLink class="go" :to="featureRoute('music', 'source')" @click="open = false">{{ t('music.login.goSettings') }}</RouterLink></template>
    <template v-else-if="way !== 'qr'" #actions><GlassButton block type="submit" form="music-login" :disabled="busy || (way === 'cookie' && !cookie.trim())">{{ t(busy ? 'music.login.checking' : 'music.login.cookieGo') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .box { display: flex; flex-direction: column; gap: 12px; padding-bottom: 4px; }
  .qr { position: relative; align-self: center; width: min(216px, 60cqw); aspect-ratio: 1; border-radius: 16px; overflow: hidden; display: grid; place-items: center; background: var(--ghost-bg); }
  .qr img { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
  .qr[data-state='expired'] img, .qr[data-state='failed'] img, .qr[data-state='scanned'] img { opacity: 0.12; }
  .again { position: absolute; }
  .state { text-align: center; font-size: 14px; line-height: 1.6; }
  .hint { font-size: 12.5px; line-height: 1.65; color: var(--text-soft); }
  .note { padding-top: 10px; border-top: 1px solid var(--hairline); }
  .bad { font-size: 13px; line-height: 1.6; color: var(--danger); }
  .go { width: 100%; min-height: 44px; border-radius: 22px; display: grid; place-items: center; background: var(--pill-bg); color: var(--pill-text); text-shadow: none; text-decoration: none; font-size: 14px; }
}
</style>
