<script setup lang="ts">
// 搭建伺服器的步驟。程式碼就是 server/music-worker.js，按一下複製。
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton } from '@/ui'
import { useShare } from '../composables/useShare'

const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const { copy } = useShare()
async function copyCode(): Promise<void> {
  const { default: code } = await import('../../../../server/music-worker.js?raw')
  await copy(code, 'music.guide.copied')
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('music.guide.title')">
    <div class="box">
      <p>{{ t('music.guide.intro') }}</p>
      <ol>
        <li v-for="n in 4" :key="n">{{ t(`music.guide.step${n}`) }}</li>
      </ol>
      <p class="hint">{{ t('music.guide.note') }}</p>
    </div>
    <template #actions>
      <div class="acts">
        <GlassButton block data-act="copy-code" @click="copyCode">{{ t('music.guide.copy') }}</GlassButton>
        <a class="link" href="https://dash.cloudflare.com/?to=/:account/workers-and-pages" target="_blank" rel="noopener noreferrer">{{ t('music.guide.open') }}</a>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .box { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; font-size: 14px; line-height: 1.7; }
  ol { margin: 0; padding-inline-start: 20px; display: flex; flex-direction: column; gap: 8px; list-style: decimal; }
  .hint { font-size: 12.5px; line-height: 1.65; color: var(--text-soft); }
  .acts { width: 100%; display: flex; flex-direction: column; gap: 4px; }
  .link { min-height: 44px; display: grid; place-items: center; font-size: 13.5px; color: var(--accent); }
}
</style>
