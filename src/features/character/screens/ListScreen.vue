<script setup lang="ts">
// 角色庫：封面或列表，點進去編輯；頂欄右上寫新卡，也可以匯入檔案（一次好幾張）。
import { computed, ref } from 'vue'
import { featureRoute, isUsable, loadRepo, useRepoQuery } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { listPeople, type Filing } from '@/core/identity'
import { AppScreen, AsyncBlock, EmptyState, GlassButton, Icon, PeopleLibrary, showToast } from '@/ui'
import { useCardFiles } from '../composables/useCardFiles'
import type { CharacterRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('character', () => listPeople())
const { busy, progress, load } = useCardFiles()
const input = ref<HTMLInputElement>()
const importText = computed(() => (progress.value ? t('character.file.progress', progress.value) : busy.value ? t('common.loading') : t('character.file.import')))
async function pick(): Promise<void> {
  const files = [...(input.value?.files ?? [])]
  input.value!.value = ''
  await load(files)
  await reload()
}
async function file(ids: string[], filing: Filing): Promise<void> {
  try { await (await loadRepo<CharacterRepo>('character')).file(ids, filing) } catch { return showToast(t('common.error'), 'error') }
  await reload()
}
</script>

<template>
  <AppScreen screen="character-list" feature="character" :title="t('character.title')" :sub="data?.length ? t('character.count', { n: data.length }) : undefined" back-to="/">
    <template #end>
      <RouterLink :to="featureRoute('character', 'edit')" data-part="button" data-state="round" :aria-label="t('character.new')"><Icon name="plus" /></RouterLink>
    </template>
    <input ref="input" hidden multiple type="file" accept="image/png,application/json,.json" :aria-label="t('character.file.import')" @change="pick">
    <AsyncBlock :loading="loading && !data" :error="error" @retry="reload">
      <EmptyState v-if="!data?.length" :text="t('character.empty')"><GlassButton variant="ghost" size="sm" :disabled="busy" @click="input?.click()">{{ importText }}</GlassButton></EmptyState>
      <PeopleLibrary v-else :people="data" page="character" :to="(p) => featureRoute('character', 'edit', { id: p.id })" @file="file">
        <template #tools><GlassButton variant="ghost" size="sm" :disabled="busy" @click="input?.click()"><Icon name="upload" :size="15" />{{ importText }}</GlassButton></template>
        <template v-if="isUsable('chat')" #end="{ person }">
          <RouterLink class="talk" :to="featureRoute('chat', 'room', { with: person.id })" :aria-label="t('character.chatWith', { name: person.name })"><Icon name="chat" :size="20" /></RouterLink>
        </template>
      </PeopleLibrary>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .talk { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: var(--accent-soft); color: inherit; }
  .talk:hover { color: var(--accent); }
}
</style>
