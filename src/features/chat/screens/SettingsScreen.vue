<script setup lang="ts">
// 聊天設定：你在這裡是誰、他記得什麼、會用到哪些世界書、和哪些 App 有關聯。
import { computed, ref } from 'vue'
import { aiReady } from '@/core/ai'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, EmptyState, GlassButton, GlassCard, IdentitySheet, ModalDialog, SegmentTabs, TextField, ToggleSwitch } from '@/ui'
import BookList from '../components/BookList.vue'
import MemoryDraftSheet from '../components/MemoryDraftSheet.vue'
import { useChatSettings } from '../composables/useChatSettings'
import { useMyFace } from '../composables/useMyFace'

const { t } = useI18n()
const { id, contact, options, form, links, loading, error, memory, load, save, type, wipe } = useChatSettings()
const { thinking, reviewing, draft, remember, accept } = memory
const { me, choosing, become } = useMyFace(contact)
const back = `/app/chat/room?id=${encodeURIComponent(id)}`
const follow = computed(() => ({ id: '', label: t('chat.settings.follow') }))
const groups = computed(() => (['knows', 'actions'] as const).map((kind) => ({ kind, items: links.value.filter((l) => l.kind === kind) })).filter((g) => g.items.length))
const asking = ref<'clear' | 'remove'>()
const confirming = computed({ get: () => !!asking.value, set: (v) => { if (!v) asking.value = undefined } })
function toggle(key: string, on: boolean): void {
  void save({ links: { ...form.links, [key]: on } })
}
</script>

<template>
  <AppScreen screen="chat-settings" feature="chat" :title="t('chat.more')" :back-to="back">
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!contact" :text="t('chat.missing')" />
      <div v-else class="page">
        <div class="hero">
          <AvatarBlob :seed="contact.seed" :asset-id="contact.avatarId" :size="72" shape="round" />
          <h2>{{ contact.name }}</h2>
          <div class="links">
            <RouterLink v-if="contact.characterId && isUsable('character')" :to="featureRoute('character', 'edit', { id: contact.characterId })">{{ t('chat.settings.card') }}</RouterLink>
            <RouterLink v-if="isUsable('prompts')" :to="featureRoute('prompts', 'preview', { chat: id })">{{ t('chat.settings.inspect') }}</RouterLink>
          </div>
        </div>
        <GlassCard radius="card" pad="16px 18px" class="card">
          <TextField :model-value="form.nickname" :label="t('chat.settings.nickname')" :placeholder="t('chat.settings.nicknamePh')" @update:model-value="type({ nickname: $event })" />
          <div v-if="me" class="row"><span>{{ t('chat.settings.persona') }}</span><button type="button" class="me" data-role="me" @click="choosing = true"><AvatarBlob :seed="me.seed" :size="28" shape="round" />{{ me.name }}</button></div>
          <div v-if="options.presets.length"><h3>{{ t('chat.settings.preset') }}</h3><SegmentTabs :model-value="form.presetId" :items="[follow, ...options.presets]" :label="t('chat.settings.preset')" @update:model-value="save({ presetId: $event })" /></div>
          <div class="row"><span>{{ t('chat.settings.pin') }}</span><ToggleSwitch :model-value="form.pinned" :label="t('chat.settings.pin')" @update:model-value="save({ pinned: $event })" /></div>
        </GlassCard>
        <GlassCard radius="card" pad="16px 18px" class="card">
          <TextField :model-value="form.memory" multiline :rows="4" :label="t('chat.memory.title')" :placeholder="t('chat.memory.placeholder')" @update:model-value="type({ memory: $event })" />
          <GlassButton v-if="aiReady" variant="ghost" :disabled="thinking" @click="remember">{{ thinking ? t('chat.memory.working') : t('chat.memory.run') }}</GlassButton>
          <p v-else class="hint">{{ t('chat.memory.needApi') }}</p>
        </GlassCard>
        <section v-if="isUsable('worldbook')"><h3>{{ t('chat.settings.books') }}</h3><BookList :books="options.books" /></section>
        <GlassCard v-for="g in groups" :key="g.kind" radius="card" pad="16px 18px" class="card">
          <h3>{{ t(`chat.settings.${g.kind}`) }}</h3>
          <div v-for="l in g.items" :key="l.key" class="row" :data-link="l.key"><span>{{ l.label }}<small>{{ l.app }}</small></span><ToggleSwitch :model-value="l.on" :label="l.label" @update:model-value="toggle(l.key, $event)" /></div>
        </GlassCard>
        <div class="end">
          <GlassButton variant="ghost" data-role="danger" block @click="asking = 'clear'">{{ t('chat.settings.clear') }}</GlassButton>
          <GlassButton variant="ghost" data-role="danger" block @click="asking = 'remove'">{{ t('chat.settings.remove') }}</GlassButton>
        </div>
      </div>
    </AsyncBlock>
    <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.hint')" @pick="become" />
    <MemoryDraftSheet v-model:open="reviewing" :draft="draft" :current="form.memory" @accept="accept" />
    <ModalDialog v-model:open="confirming" :title="t(`chat.settings.${asking ?? 'clear'}Confirm`)" :message="t('chat.settings.wipeHint')" danger @confirm="wipe(asking === 'remove')" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .page { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; padding-bottom: 28px; }
  .hero { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  h2 { font-size: 18px; font-weight: var(--weight-regular); }
  h3 { margin-bottom: 8px; font-size: 13px; font-weight: var(--weight-regular); color: var(--text-soft); }
  .links { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  .links a { min-height: 38px; display: inline-flex; align-items: center; padding: 0 16px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); color: inherit; font-size: 13px; text-decoration: none; }
  .links a:hover { border-color: currentColor; }
  .card { display: flex; flex-direction: column; gap: 14px; }
  .card > h3 { margin: 0; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 14px; }
  .row small { display: block; margin-top: 2px; font-size: 11.5px; color: var(--text-soft); }
  .me { min-height: 40px; display: inline-flex; align-items: center; gap: 8px; padding: 0 14px 0 6px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 13px; }
  .me:hover { border-color: currentColor; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  /* 兩個都不能復原：只用危險色的字和細框，上下隔開，才不會按錯。 */
  .end { display: flex; flex-direction: column; gap: 28px; margin-top: 12px; }
  .end [data-role='danger'] { border-color: color-mix(in srgb, var(--danger) 45%, transparent); background: var(--panel-bg); color: var(--danger); }
}
</style>
