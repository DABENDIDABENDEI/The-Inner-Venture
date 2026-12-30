<script setup lang="ts">
// 音樂設置：網易雲帳號、歌從哪裡來、伺服器網址、音質。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, GlassButton, Icon, ModalDialog, SegPick, showToast, TextField } from '@/ui'
import CoverTile from '../components/CoverTile.vue'
import GuideSheet from '../components/GuideSheet.vue'
import LoginSheet from '../components/LoginSheet.vue'
import { useAccount } from '../composables/useAccount'
import { askServer } from '../data/sources'
import { cleanServer, settings } from '../data/settings'
import { seedOf } from '../logic/covers'
import type { MusicSettings, Quality } from '../types'

const { t } = useI18n()
const { login, sync, leave, reason } = useAccount()
const signing = ref(false)
const leaving = ref(false)
const guide = ref(false)
const testing = ref(false)
const address = ref(settings.value.server)
const result = ref<{ ok: boolean; text: string }>()
const SOURCES = ['public', 'server'] as const
const qualities = computed(() => (['standard', 'high', 'lossless'] as const).map((v) => ({ v, label: t(`music.source.q.${v}`) })))
const set = (change: Partial<MusicSettings>): void => { settings.value = { ...settings.value, ...change } }
const quality = computed<Quality>({ get: () => settings.value.quality, set: (v) => set({ quality: v }) })

async function test(): Promise<void> {
  const server = cleanServer(address.value)
  if (!server) {
    result.value = { ok: false, text: t('music.source.badAddress') }
    return
  }
  address.value = server
  set({ server })
  testing.value = true
  result.value = undefined
  try {
    // 真的問一首歌，才知道伺服器連不連得到網易雲。
    await askServer('/song/detail', { ids: '186016' })
    result.value = { ok: true, text: t('music.source.ok') }
  } catch (err) { result.value = { ok: false, text: reason(err) } } finally { testing.value = false }
}
async function quit(): Promise<void> {
  try { await leave() } catch (err) {
    console.warn('[music] sign out failed', err)
    showToast(t('common.error'), 'error')
  }
}
</script>

<template>
  <AppScreen screen="music-source" feature="music" :title="t('music.source.title')" back-to="/app/music/library" frost>
    <div class="page">
      <section>
        <h2>{{ t('music.source.account') }}</h2>
        <div class="card me">
          <template v-if="login">
            <CoverTile :item="{ cover: seedOf(login.uid), pic: login.pic }" :size="44" shape="round" />
            <span class="main">{{ login.name || login.uid }}</span>
            <GlassButton variant="ghost" size="sm" @click="leaving = true">{{ t('music.source.logout') }}</GlassButton>
          </template>
          <template v-else>
            <span class="main">{{ t('music.source.notLogged') }}<small>{{ t('music.source.notLoggedHint') }}</small></span>
            <GlassButton size="sm" data-act="login" @click="signing = true">{{ t('music.source.login') }}</GlassButton>
          </template>
        </div>
      </section>
      <section>
        <h2>{{ t('music.source.from') }}</h2>
        <div class="card" role="radiogroup" :aria-label="t('music.source.from')">
          <button v-for="x in SOURCES" :key="x" type="button" role="radio" class="pick" :aria-checked="settings.source === x" :data-source="x" @click="set({ source: x })">
            <span class="main">{{ t(`music.source.${x}`) }}<small>{{ t(`music.source.${x}Hint`) }}</small></span>
            <Icon v-if="settings.source === x" name="check" :size="18" />
          </button>
        </div>
        <form v-if="settings.source === 'server'" class="card server" @submit.prevent="test">
          <TextField v-model="address" keyboard="url" :label="t('music.source.address')" placeholder="https://" />
          <p v-if="result" class="note" :class="{ bad: !result.ok }" role="status">{{ result.text }}</p>
          <div class="acts">
            <GlassButton type="submit" data-act="test" :disabled="testing || !address.trim()">{{ t(testing ? 'music.source.testing' : 'music.source.test') }}</GlassButton>
            <GlassButton variant="ghost" data-act="guide" @click="guide = true">{{ t('music.source.guide') }}</GlassButton>
          </div>
        </form>
      </section>
      <section v-if="settings.source === 'server'">
        <h2>{{ t('music.source.quality') }}</h2>
        <div class="card server">
          <SegPick v-model="quality" block :options="qualities" :label="t('music.source.quality')" />
          <p class="note">{{ t('music.source.qualityHint') }}</p>
        </div>
      </section>
    </div>
    <LoginSheet v-model:open="signing" @done="sync(true)" />
    <GuideSheet v-model:open="guide" />
    <ModalDialog v-model:open="leaving" :title="t('music.source.logoutAsk')" :message="t('music.source.logoutHint')" :confirm-text="t('music.source.logout')" @confirm="quit" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .page { max-width: 540px; margin-inline: auto; padding-bottom: 24px; display: flex; flex-direction: column; gap: 18px; }
  h2 { margin: 0 4px 8px; font-size: 13px; font-weight: var(--weight-regular); letter-spacing: 1px; opacity: 0.85; }
  .card { padding: 4px 16px; border: 1px solid var(--glass-border); border-radius: 20px; background: var(--panel-bg); }
  .me { min-height: 68px; padding-block: 12px; display: flex; align-items: center; gap: 12px; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; font-size: 15px; overflow-wrap: anywhere; }
  small, .note { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .pick { width: 100%; min-height: 64px; padding: 10px 0; display: flex; align-items: center; gap: 12px; text-align: start; color: inherit; border-bottom: 1px solid var(--hairline); }
  .pick:last-child { border-bottom: 0; }
  .pick svg { flex: none; color: var(--accent); }
  .server { margin-top: 10px; padding-block: 14px; display: flex; flex-direction: column; gap: 10px; }
  section > h2 + .server { margin-top: 0; }
  .acts { display: flex; flex-wrap: wrap; gap: 10px; }
  .acts > * { flex: 1 1 120px; }
  .bad { color: var(--danger); }
}
</style>
