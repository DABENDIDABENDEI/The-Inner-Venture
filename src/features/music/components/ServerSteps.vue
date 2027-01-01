<script setup lang="ts">
// 架伺服器的四步，每一步要按的東西就放在那一步裡。最後一步連上就好了。程式碼就是 server/music-worker.js。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon, TextField } from '@/ui'
import { useServer } from '../composables/useServer'
import { useShare } from '../composables/useShare'

const emit = defineEmits<{ done: [] }>()
const { t } = useI18n()
const { copy } = useShare()
const { address, testing, result, connect, paste } = useServer()
const DASHBOARD = 'https://dash.cloudflare.com/?to=/:account/workers-and-pages'
const copied = ref(false)
const opened = ref(false)
async function copyCode(): Promise<void> {
  const { default: code } = await import('../../../../server/music-worker.js?raw')
  await copy(code, 'music.guide.copied')
  copied.value = true
}
async function submit(): Promise<void> { if (await connect()) emit('done') }
</script>

<template>
  <div class="steps" data-part="server-steps">
    <p class="why">{{ t('music.guide.intro') }}</p>
    <ol>
      <li :data-done="opened || undefined">
        <b>{{ t('music.guide.open') }}</b>
        <p>{{ t('music.guide.step1') }}</p>
        <a class="link" :href="DASHBOARD" target="_blank" rel="noopener noreferrer" @click="opened = true">{{ t('music.guide.open') }}<Icon name="share" :size="16" /></a>
      </li>
      <li>
        <b>{{ t('music.guide.create') }}</b>
        <p>{{ t('music.guide.step2') }}</p>
      </li>
      <li :data-done="copied || undefined">
        <b>{{ t('music.guide.code') }}</b>
        <p>{{ t('music.guide.step3') }}</p>
        <GlassButton variant="ghost" size="sm" data-act="copy-code" @click="copyCode">{{ t(copied ? 'music.guide.copied' : 'music.guide.copy') }}</GlassButton>
      </li>
      <li :data-done="result?.ok || undefined">
        <b>{{ t('music.guide.fill') }}</b>
        <p>{{ t('music.guide.step4') }}</p>
        <form class="form" @submit.prevent="submit">
          <span class="line"><TextField v-model="address" class="field" keyboard="url" :label="t('music.source.address')" :placeholder="t('music.guide.example')" /><GlassButton variant="ghost" class="paste" data-act="paste" @click="paste">{{ t('music.guide.paste') }}</GlassButton></span>
          <p v-if="result" class="result" :class="{ bad: !result.ok }" role="status">{{ result.text }}</p>
          <GlassButton block type="submit" data-act="connect" :disabled="testing || !address.trim()">{{ t(testing ? 'music.source.testing' : 'music.guide.connect') }}</GlassButton>
        </form>
      </li>
    </ol>
    <p class="note">{{ t('music.guide.note') }}</p>
  </div>
</template>

<style scoped>
@layer features {
  .steps { display: flex; flex-direction: column; gap: 14px; padding-bottom: 6px; font-size: 14px; line-height: 1.65; }
  ol { margin: 0; padding: 0; list-style: none; counter-reset: step; display: flex; flex-direction: column; }
  li { position: relative; padding: 0 0 18px 40px; counter-increment: step; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  li::before {
    content: counter(step); position: absolute; left: 0; top: -2px; width: 27px; height: 27px; display: grid; place-items: center; border-radius: 50%; font-size: 13.5px;
    border: 1px solid var(--accent); color: var(--accent);
  }
  li[data-done]::before { content: '✓'; background: var(--accent); color: var(--page-bg); }
  li:not(:last-child)::after { content: ''; position: absolute; left: 13px; top: 30px; bottom: 6px; width: 1px; background: var(--hairline); }
  b { font-weight: var(--weight-medium); font-size: 14.5px; }
  p { overflow-wrap: anywhere; }
  li > p, .why { font-size: 13px; color: var(--text-soft); }
  .link {
    min-height: 36px; margin-top: 6px; padding: 4px 16px; display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--ghost-border); border-radius: 18px;
    background: var(--ghost-bg); color: inherit; font-size: 13px; text-decoration: none;
  }
  li > button { margin-top: 6px; }
  .form { width: 100%; margin-top: 6px; display: flex; flex-direction: column; gap: 10px; }
  .line { display: flex; align-items: flex-end; gap: 8px; }
  .field { flex: 1; min-width: 0; }
  .paste { flex: none; min-height: 44px; }
  .result { font-size: 13px; }
  .bad { color: var(--danger); }
  .note { padding-top: 10px; border-top: 1px solid var(--hairline); font-size: 12.5px; color: var(--text-soft); }
}
</style>
