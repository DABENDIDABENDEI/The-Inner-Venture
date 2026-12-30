<script setup lang="ts">
// 書的下面：翻頁、第幾頁，和這一頁能做的事。
import { computed } from 'vue'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import type { DiaryPage } from '../types'

const props = defineProps<{ page?: DiaryPage; at: number; last: number; name: string; reading: boolean; voice: boolean; chat: boolean }>()
const emit = defineEmits<{ step: [by: number]; read: []; note: []; talk: []; remove: [] }>()
const { t } = useI18n()
const his = computed(() => props.page?.by === 'him')
const draft = computed(() => props.page?.by === 'me' && !props.page.given)
</script>

<template>
  <nav class="tools" :aria-label="t('diary.tools.label')">
    <button type="button" class="turn" :aria-label="t('diary.tools.prev')" :disabled="at <= 0" @click="emit('step', -1)"><Icon name="back" :size="20" /></button>
    <div class="acts">
      <template v-if="page">
        <button v-if="his && voice" type="button" data-act="read" @click="emit('read')"><Icon :name="reading ? 'pause' : 'volume'" :size="20" />{{ t(reading ? 'diary.tools.stop' : 'diary.tools.read') }}</button>
        <button v-if="his" type="button" data-act="note" @click="emit('note')"><Icon name="edit" :size="20" />{{ t('diary.tools.note') }}</button>
        <RouterLink v-if="draft" data-act="edit" :to="featureRoute('diary', 'write', { with: page.characterId, id: page.id })"><Icon name="edit" :size="20" />{{ t('diary.tools.edit') }}</RouterLink>
        <button v-if="chat && !draft" type="button" data-act="talk" @click="emit('talk')"><Icon name="chat" :size="20" />{{ t('diary.tools.talk') }}</button>
        <button type="button" data-act="remove" @click="emit('remove')"><Icon name="trash" :size="20" />{{ t('common.delete') }}</button>
      </template>
      <span v-else class="where">{{ at <= 0 ? t('diary.tools.cover') : t('diary.tools.next') }}</span>
    </div>
    <button type="button" class="turn" :aria-label="t('diary.tools.forward')" :disabled="at >= last" @click="emit('step', 1)"><Icon name="forward" :size="20" /></button>
  </nav>
</template>

<style scoped>
@layer features {
  .tools { width: min(100%, 620px); min-height: 54px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .turn { width: 44px; height: 44px; flex: none; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .turn:disabled { opacity: 0.3; }
  .acts { min-width: 0; display: flex; justify-content: center; gap: 4px; }
  .acts > button, .acts > a { min-width: 58px; min-height: 50px; padding: 4px 6px; display: grid; justify-items: center; align-content: center; gap: 4px; font-size: 11.5px; line-height: 1.2; color: inherit; text-decoration: none; border-radius: 14px; }
  .acts > *:active { background: var(--ghost-bg); }
  .where { font-size: 13px; color: var(--text-soft); }
}
</style>
