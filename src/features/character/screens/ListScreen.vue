<script setup lang="ts">
// 寫卡：角色卡一張張排開，點進去編輯；右下角寫新卡。
import { useI18n } from '@/core/i18n'
import { featureRoute, useRepoQuery } from '@/core/feature'
import { AppScreen, AsyncBlock, AvatarBlob, EmptyState, GlassCard, Icon } from '@/ui'
import type { CharacterRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('character', (r: CharacterRepo) => r.list())
</script>

<template>
  <AppScreen screen="character-list" feature="character" :title="t('character.title')" back-to="/">
    <p class="serif lead">{{ t('character.whisper') }}</p>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!data?.length" :text="t('character.empty')" />
      <div v-else class="grid">
        <RouterLink v-for="c in data" :key="c.id" :to="featureRoute('character', 'edit', { id: c.id })" class="link">
          <GlassCard radius="card" pad="16px" class="card">
            <AvatarBlob :seed="c.seed" :size="56" shape="round" />
            <span class="name">{{ c.name }}</span>
            <span class="tag">{{ c.tagline }}</span>
            <span class="chips"><span v-for="x in c.tags" :key="x" class="chip">{{ x }}</span></span>
          </GlassCard>
        </RouterLink>
      </div>
    </AsyncBlock>
    <template #bottom>
      <RouterLink :to="featureRoute('character', 'edit')" class="fab" :aria-label="t('character.new')"><Icon name="plus" /></RouterLink>
    </template>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { font-size: 17px; opacity: 0.85; margin-bottom: 14px; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding-bottom: 90px; }
  .link { color: inherit; text-decoration: none; }
  .card { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
  .name { margin-top: 4px; font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .tag { font-size: 11.5px; line-height: 1.5; opacity: 0.8; }
  .chips { margin-top: 4px; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; }
  .chip { height: 20px; padding: 0 8px; border-radius: 10px; border: 1px solid var(--ghost-border); font-size: 10.5px; line-height: 18px; }
  .fab {
    position: absolute; right: 24px; bottom: calc(24px + var(--safe-bottom)); width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    background: var(--pill-bg); color: var(--pill-text); box-shadow: 0 0 0 5px rgba(255, 255, 255, 0.06), var(--pill-glow); text-shadow: none;
  }
}
</style>
