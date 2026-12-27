<script setup lang="ts">
// 回覆建議的設定：什麼時候想、用哪一組 API。所有對話共用，改了就存。
import { computed } from 'vue'
import { backupProfile, backupReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { BottomSheet, Icon, SegPick } from '@/ui'
import { ideaApi, ideaMode } from '../logic/ideas'
import PromptLink from './PromptLink.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ chatId: string }>()
const { t } = useI18n()
const whens = computed(() => (['auto', 'manual'] as const).map((v) => ({ v, label: t(`chat.ideas.when.${v}`) })))
const apis = computed(() => (['main', 'backup'] as const).map((v) => ({ v, label: t(`chat.ideas.api.${v}`) })))
const hint = computed(() => t(`chat.ideas.hint.${ideaMode.when === 'manual' ? 'manual' : ideaApi()}`))
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('chat.ideas.settings')">
    <div class="form" data-set="ideas">
      <h3>{{ t('chat.ideas.when.label') }}</h3>
      <SegPick v-model="ideaMode.when" block :label="t('chat.ideas.when.label')" :options="whens" />
      <h3>{{ t('chat.ideas.api.label') }}</h3>
      <SegPick v-model="ideaMode.api" block :label="t('chat.ideas.api.label')" :options="apis" />
      <p>{{ hint }}</p>
      <RouterLink v-if="ideaMode.api === 'backup'" class="row" to="/settings/api">
        <span>{{ t('chat.ideas.api.backup') }}</span><span class="value">{{ backupReady ? backupProfile?.name : t('chat.ideas.noBackup') }}</span><Icon name="forward" :size="16" />
      </RouterLink>
      <PromptLink :text="ideaMode.when === 'auto' && ideaApi() === 'main' ? 'chat.ideas.along' : 'chat.ideas.system'" :chat-id="chatId" />
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 12px; padding-bottom: 6px; }
  h3 { font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 1px; opacity: 0.85; }
  p { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .row { min-height: 48px; padding: 0 14px; display: flex; align-items: center; gap: 8px; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); font-size: 14px; color: inherit; text-decoration: none; }
  .value { flex: 1; min-width: 0; text-align: end; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: 0.8; }
}
</style>
