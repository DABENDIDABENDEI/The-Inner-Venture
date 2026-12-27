<script setup lang="ts">
// 照片牆：兩欄錯落排列；右上角加照片；點一張放大看。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { loadRepo, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, EmptyState, Icon, ModalDialog, showToast } from '@/ui'
import PhotoTile from '../components/PhotoTile.vue'
import type { PhotoRepo } from '../data/repo'
import { shrink } from '../logic/shrink'
import type { Photo } from '../types'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('photo-wall', (r: PhotoRepo) => r.list())
const viewing = ref<Photo | null>(null)
const open = computed({ get: () => !!viewing.value, set: (v: boolean) => { if (!v) viewing.value = null } })
const cols = computed(() => {
  const list = data.value ?? []
  return [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)]
})

async function onFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  try {
    await (await loadRepo<PhotoRepo>('photo-wall')).add(await shrink(file), file.name.replace(/\.[^.]+$/, ''))
    showToast(t('photo-wall.added'))
    await reload()
  } catch { showToast(t('common.badImage'), 'error') }
}
async function remove(): Promise<void> {
  // 按下確認時彈窗會先關掉、清掉 viewing，所以先記住是哪一張。
  const id = viewing.value?.id
  if (!id) return
  try {
    await (await loadRepo<PhotoRepo>('photo-wall')).remove(id)
    await reload()
  } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <AppScreen screen="photo-wall" feature="photo-wall" :title="t('photo-wall.title')" back-to="/">
    <template #end>
      <label class="add"><Icon name="plus" /><span class="sr">{{ t('photo-wall.add') }}</span><input type="file" accept="image/*" @change="onFile"></label>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!data?.length" />
      <div v-else class="cols">
        <div v-for="(col, c) in cols" :key="c" class="col">
          <button v-for="(p, i) in col" :key="p.id" type="button" class="card" :aria-label="p.caption" @click="viewing = p">
            <span class="pic" :style="{ height: `${(i + c) % 3 === 0 ? 210 : 150}px` }"><PhotoTile :tone="p.tone" :src="p.src" :radius="18" /></span>
            <span class="cap">{{ p.caption }}</span>
            <span class="meta">{{ p.date }} · {{ t(`photo-wall.by.${p.by}`) }}</span>
          </button>
        </div>
      </div>
    </AsyncBlock>
    <ModalDialog v-model:open="open" :title="viewing?.caption ?? ''" :confirm-text="t('photo-wall.remove')" danger @confirm="remove">
      <div v-if="viewing" class="big"><PhotoTile :tone="viewing.tone" :src="viewing.src" :radius="18" /></div>
      <p v-if="viewing" class="meta">{{ viewing.date }} · {{ t(`photo-wall.by.${viewing.by}`) }}</p>
    </ModalDialog>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .add { position: relative; width: var(--tap-size); height: var(--tap-size); border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1px solid var(--glass-border); background: var(--round-btn-bg); box-shadow: var(--soft-glow, 0 0 10px var(--hairline)); cursor: pointer; }
  .add::after { content: ''; position: absolute; inset: -6px -4px; }
  .add input { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }
  .add:focus-within { outline: 2px solid var(--accent); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .cols { display: flex; gap: 12px; padding-bottom: 20px; }
  .col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
  .card { display: flex; flex-direction: column; gap: 4px; text-align: left; color: inherit; }
  /* 瀏覽器的按鈕不會自動把內容撐滿，寬度要自己給。 */
  .pic { display: block; width: 100%; }
  .cap { margin-top: 4px; font-size: 13px; font-weight: var(--weight-regular); }
  .meta { font-size: 11px; opacity: 0.7; }
  .big { height: 300px; margin-bottom: 8px; }
  /* 電腦：照片排成四欄。 */
  @container phone (min-width: 1000px) {
    .cols { display: block; columns: 4; column-gap: 16px; }
    .col { display: contents; }
    .card { width: 100%; margin-bottom: 18px; break-inside: avoid; }
  }
}
</style>
