<script setup lang="ts">
// 導入歌單：貼上網易雲的連結。貼的是個人主頁時，列出公開的歌單讓人挑。
import { ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, GlassButton, Icon, TextField } from '@/ui'
import { useImport } from '../composables/useImport'
import CoverTile from './CoverTile.vue'

const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const link = ref('')
const { busy, error, found, done, start, pick, reset } = useImport()
watch(open, (on) => {
  if (!on) return
  link.value = ''
  reset()
})
async function go(): Promise<void> {
  if (link.value.trim() && await start(link.value)) open.value = false
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('music.import.title')">
    <form id="music-import" class="form" @submit.prevent="go">
      <TextField v-model="link" :label="t('music.import.label')" :placeholder="t('music.import.placeholder')" />
      <p v-if="error" class="bad" role="alert">{{ error }}</p>
      <p v-else class="hint">{{ t('music.import.hint') }}</p>
    </form>
    <div v-if="found.length" class="list">
      <p class="hint">{{ t('music.import.pick') }}</p>
      <button v-for="x in found" :key="x.id" type="button" class="row" :disabled="busy || done.has(x.id)" @click="pick(x)">
        <CoverTile :item="x" :size="40" /><span class="name">{{ x.name }}</span><span class="n">{{ t('music.library.count', { n: x.count }) }}</span><Icon :name="done.has(x.id) ? 'check' : 'plus'" :size="16" />
      </button>
    </div>
    <template #actions><GlassButton block type="submit" form="music-import" :disabled="busy || !link.trim()">{{ t(busy ? 'music.import.reading' : 'music.import.go') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 8px; padding-bottom: 8px; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .bad { font-size: 13px; line-height: 1.6; color: var(--danger); }
  .list { display: flex; flex-direction: column; }
  .row { min-height: 56px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid var(--hairline); color: inherit; text-align: start; }
  .row:last-child { border-bottom: 0; }
  .name { flex: 1; min-width: 0; font-size: 14.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .n { font-size: 12px; opacity: 0.75; }
}
</style>
