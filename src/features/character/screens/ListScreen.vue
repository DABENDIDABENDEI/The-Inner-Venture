<script setup lang="ts">
// 寫卡：角色卡一張張排開，點進去編輯；頂欄右上寫新卡。
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, AvatarBlob, EmptyState, GlassCard, Icon } from '@/ui'
import type { CharacterRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('character', (r: CharacterRepo) => r.list())
</script>

<template>
  <AppScreen screen="character-list" feature="character" :title="t('character.title')" back-to="/">
    <template #end>
      <RouterLink :to="featureRoute('character', 'edit')" data-part="button" data-state="round" :aria-label="t('character.new')"><Icon name="plus" /></RouterLink>
    </template>
    <p class="serif lead">{{ t('character.whisper') }}</p>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!data?.length" :text="t('character.empty')" />
      <div v-else class="grid">
        <RouterLink v-for="c in data" :key="c.id" :to="featureRoute('character', 'edit', { id: c.id })" class="link">
          <GlassCard radius="card" pad="16px" class="card">
            <AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="56" shape="round" />
            <span class="name">{{ c.name }}</span>
            <span class="tag">{{ c.tagline }}</span>
            <span class="chips"><span v-for="x in c.tags" :key="x" class="chip">{{ x }}</span></span>
          </GlassCard>
        </RouterLink>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { font-size: 17px; opacity: 0.85; margin-bottom: 14px; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); padding-bottom: var(--space-4); }
  .link { color: inherit; text-decoration: none; }
  .card { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
  .name { margin-top: 4px; font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .tag { font-size: 12.5px; line-height: 1.5; opacity: 0.94; }
  .chips { margin-top: 4px; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; }
  .chip { min-height: 20px; max-width: 100%; padding: 0 8px; border-radius: 10px; border: 1px solid var(--ghost-border); font-size: 10.5px; line-height: 18px; }
}
</style>
