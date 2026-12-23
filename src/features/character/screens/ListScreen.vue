<script setup lang="ts">
// 寫卡：角色卡一張張排開，點進去編輯；頂欄右上寫新卡，也可以匯入檔案。
import { ref } from 'vue'
import { featureRoute, isUsable, useRepoQuery } from '@/core/feature'
import { mainCharacterId } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, EmptyState, GlassButton, GlassCard, Icon } from '@/ui'
import { useCardFiles } from '../composables/useCardFiles'
import type { CharacterRepo } from '../data/repo'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('character', (r: CharacterRepo) => r.list())
const { busy, load } = useCardFiles()
const input = ref<HTMLInputElement>()
function pick(): void {
  const file = input.value?.files?.[0]
  input.value!.value = ''
  void load(file)
}
</script>

<template>
  <AppScreen screen="character-list" feature="character" :title="t('character.title')" back-to="/">
    <template #end>
      <RouterLink :to="featureRoute('character', 'edit')" data-part="button" data-state="round" :aria-label="t('character.new')"><Icon name="plus" /></RouterLink>
    </template>
    <div class="lead">
      <p class="serif">{{ t('character.whisper') }}</p>
      <input ref="input" hidden type="file" accept="image/png,application/json,.json" :aria-label="t('character.file.import')" @change="pick">
      <GlassButton variant="ghost" size="sm" :disabled="busy" @click="input?.click()">{{ busy ? t('common.loading') : t('character.file.import') }}</GlassButton>
    </div>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!data?.length" :text="t('character.empty')" />
      <div v-else class="grid">
        <article v-for="c in data" :key="c.id" class="item">
          <RouterLink :to="featureRoute('character', 'edit', { id: c.id })" class="link">
            <GlassCard radius="card" pad="16px" class="card">
              <AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="56" shape="round" />
              <span class="name">{{ c.name }}</span>
              <span class="tag">{{ c.tagline || c.description }}</span>
              <span class="chips"><span v-for="x in c.tags" :key="x" class="chip">{{ x }}</span></span>
            </GlassCard>
          </RouterLink>
          <Icon v-if="c.id === mainCharacterId" name="heart" :size="16" class="main" :aria-label="t('character.isMain')" />
          <RouterLink v-if="isUsable('chat')" class="talk" :to="featureRoute('chat', 'room', { with: c.id })" :aria-label="t('character.chatWith', { name: c.name })"><Icon name="chat" :size="18" /></RouterLink>
        </article>
      </div>
    </AsyncBlock>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .lead { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
  .lead p { min-width: 0; font-size: 17px; opacity: 0.85; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); padding-bottom: var(--space-4); }
  .item { position: relative; min-width: 0; }
  .link { display: block; height: 100%; color: inherit; text-decoration: none; }
  .main { position: absolute; top: 16px; left: 16px; color: var(--accent); }
  .talk { position: absolute; top: 4px; right: 4px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; color: inherit; opacity: 0.85; }
  .talk:hover { opacity: 1; color: var(--accent); }
  .card { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
  .name { margin-top: 4px; font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .tag { font-size: 12.5px; line-height: 1.5; opacity: 0.94; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .chips { margin-top: 4px; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; }
  .chip { min-height: 20px; max-width: 100%; padding: 0 8px; border-radius: 10px; border: 1px solid var(--ghost-border); font-size: 10.5px; line-height: 18px; }
}
</style>
