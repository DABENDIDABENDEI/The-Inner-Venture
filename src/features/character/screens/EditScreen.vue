<script setup lang="ts">
// 編輯角色卡：左邊頭像和捷徑，右邊分成人設、對話、世界書、進階四頁。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { estimateTokens } from '@/core/prompt'
import { AppScreen, GlassButton, GlassCard, Icon, ModalDialog, SegmentTabs, UnsavedDialog, showToast, useKept } from '@/ui'
import CardTop from '../components/CardTop.vue'
import DraftSheet from '../components/DraftSheet.vue'
import TabBooks from '../components/TabBooks.vue'
import TabMore from '../components/TabMore.vue'
import TabPersona from '../components/TabPersona.vue'
import TabTalk from '../components/TabTalk.vue'
import { useCardEditor } from '../composables/useCardEditor'
import { promptText } from '../logic/card'

const { t } = useI18n()
const { id, isNew, form, card, loaded, saving, save, remove, talks, fill, loadError, asking, discard, leave } = useCardEditor()
const tab = useKept('tab', 'persona')
const tabs = ['persona', 'talk', 'books', 'more'].map((x) => ({ id: x, label: t(`character.tabs.${x}`) }))
const tokens = computed(() => estimateTokens(promptText(card.value)))
const busy = ref(false)
const drafting = ref(false)
const confirming = ref(false)
const talksText = computed(() => {
  const { chats: n, sms } = talks.value
  if (!n) return sms ? t('character.removeSms') : undefined
  return t(sms ? 'character.removeBoth' : 'character.removeChats', { n })
})
async function onRemove(withTalks = false): Promise<void> {
  try { await remove(withTalks) } catch { showToast(t('common.error'), 'error') }
}
async function onSave(next?: () => unknown): Promise<void> {
  const r = await save(next)
  if (r === 'needName') showToast(t('character.needName'))
  else if (r === 'failed') showToast(t('character.saveFailed'))
}
</script>

<template>
  <AppScreen screen="character-edit" feature="character" :title="isNew ? t('character.new') : form.name" back-to="/app/character/home">
    <template #end>
      <GlassButton v-if="!isNew && loaded" :disabled="busy || saving" variant="round" :aria-label="t('character.remove')" @click="confirming = true"><Icon name="trash" :size="20" /></GlassButton>
    </template>
    <p v-if="loadError" role="alert">{{ t('common.error') }}</p>
    <div v-else class="split">
      <CardTop v-if="loaded" :id="id" v-model:busy="busy" :form="form" />
      <div v-if="loaded" class="form">
        <SegmentTabs v-model="tab" :items="tabs" :label="t('character.title')" />
        <GlassCard radius="card" pad="16px 18px" class="fields">
          <TabPersona v-if="tab === 'persona'" :form="form" />
          <TabTalk v-else-if="tab === 'talk'" :form="form" />
          <TabBooks v-else-if="tab === 'books'" :id="id" :name="form.name" />
          <TabMore v-else :form="form" :card="card" />
        </GlassCard>
        <div class="foot">
          <span>{{ t('character.tokens', { n: tokens }) }}</span>
          <GlassButton variant="ghost" size="sm" @click="drafting = true"><Icon name="sparkle" :size="16" />{{ t('character.draft.title') }}</GlassButton>
        </div>
      </div>
      <GlassButton block size="lg" class="save" :disabled="!loaded || busy || saving" @click="onSave()">{{ t('common.save') }}</GlassButton>
    </div>
    <DraftSheet v-model:open="drafting" :card="card" @draft="fill" />
    <ModalDialog
      v-model:open="confirming" :title="t('character.removeConfirm', { name: form.name })" :message="t('character.removeHint')" danger
      :confirm-text="t('character.removeCard')" :extra-text="talksText" @confirm="onRemove()" @extra="onRemove(true)"
    />
    <UnsavedDialog v-model:open="asking" @save="onSave(leave)" @discard="discard" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .form { margin-top: 16px; }
  .fields { margin-top: 12px; display: flex; flex-direction: column; gap: 14px; }
  .foot { margin-top: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 12.5px; color: var(--text-soft); }
  .save { margin: 16px 0 24px; }
  /* 電腦：左邊頭像和保存固定，右邊填資料。 */
  @container phone (min-width: 1000px) {
    .split { display: grid; grid-template: auto 1fr / 240px minmax(0, 1fr); gap: 0 28px; align-items: start; }
    .split > :first-child { position: sticky; top: 0; padding-top: 12px; }
    .save { grid-area: 2 / 1; }
    .form { grid-area: 1 / 2 / 3 / 3; margin: 0 0 20px; }
  }
}
</style>
