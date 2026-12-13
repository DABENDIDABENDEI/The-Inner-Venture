<script setup lang="ts">
// 元件展示頁：一次看到所有基本元件；上方可以直接切亮暗和簡繁。
import { ref, computed } from 'vue'
import { useI18n } from '@/core/i18n'
import {
  AppScreen, GlassCard, GlassButton, ListRow, ToggleSwitch, TextField, BottomSheet, ModalDialog, ChatBubble,
  EmptyState, LoadingState, ErrorState, SegmentTabs, CountBadge, AvatarBlob, Icon, showToast,
} from '@/ui'
import { useAppearance } from '../composables/useAppearance'

const { t } = useI18n()
const { theme, locale } = useAppearance()
const sheet = ref(false)
const dialog = ref(false)
const on = ref(true)
const text = ref('')
const tab = ref('all')
const tabs = computed(() => [
  { id: 'all', label: t('shell.gallery.tabAll') },
  { id: 'unread', label: t('shell.gallery.tabUnread'), count: 3 },
  { id: 'blocked', label: t('shell.gallery.tabBlocked') },
])
const themeTabs = computed(() => [
  { id: 'light', label: t('shell.settings.themeLight') },
  { id: 'dark', label: t('shell.settings.themeDark') },
])
const localeTabs = [{ id: 'zh-CN', label: '简体' }, { id: 'zh-TW', label: '繁體' }]
</script>

<template>
  <AppScreen screen="gallery" :title="t('shell.gallery.title')">
    <div class="stack">
      <SegmentTabs v-model="theme" :items="themeTabs" label="theme" />
      <SegmentTabs v-model="locale" :items="localeTabs" label="locale" />

      <h2 class="h">{{ t('shell.gallery.buttons') }}</h2>
      <div class="rowx">
        <GlassButton @click="showToast(t('shell.gallery.toastText'))">{{ t('shell.gallery.primary') }}</GlassButton>
        <GlassButton variant="ghost" @click="showToast(t('shell.gallery.toastError'), 'error')">{{ t('shell.gallery.secondary') }}</GlassButton>
        <GlassButton variant="round" :aria-label="t('common.more')"><Icon name="more" /></GlassButton>
        <GlassButton size="sm" disabled>{{ t('shell.gallery.disabled') }}</GlassButton>
      </div>

      <h2 class="h">{{ t('shell.gallery.card') }}</h2>
      <GlassCard>
        <div class="serif big">{{ t('shell.gallery.cardTitle') }}</div>
        <div class="soft">{{ t('shell.gallery.cardBody') }}</div>
      </GlassCard>

      <h2 class="h">{{ t('shell.gallery.list') }}</h2>
      <ListRow :title="t('shell.gallery.rowName')" :subtitle="t('shell.gallery.rowUnread')" state="highlight">
        <template #lead><AvatarBlob :seed="1" /><CountBadge :count="3" class="corner" /></template>
        <template #trail><span class="accent">23:58</span></template>
      </ListRow>
      <ListRow :title="t('shell.gallery.rowName2')" :subtitle="t('shell.gallery.rowLong')">
        <template #lead><AvatarBlob :seed="4" /></template>
        <template #trail><span class="soft">07:40</span></template>
      </ListRow>

      <h2 class="h">{{ t('shell.gallery.inputs') }}</h2>
      <GlassCard class="form">
        <div class="rowx between"><span>{{ t('shell.gallery.switch') }}</span><ToggleSwitch v-model="on" :label="t('shell.gallery.switch')" /></div>
        <TextField v-model="text" :label="t('shell.gallery.input')" :placeholder="t('shell.gallery.placeholder')" />
      </GlassCard>

      <h2 class="h">{{ t('shell.gallery.tabs') }}</h2>
      <SegmentTabs v-model="tab" :items="tabs" :label="t('shell.gallery.tabs')" />

      <h2 class="h">{{ t('shell.gallery.bubbles') }}</h2>
      <div class="chat">
        <ChatBubble role="system">{{ t('shell.gallery.bubbleSystem') }}</ChatBubble>
        <ChatBubble role="char" :meta="t('shell.gallery.bubbleMeta')">{{ t('shell.gallery.bubbleChar') }}</ChatBubble>
        <ChatBubble role="user" :meta="t('shell.gallery.bubbleRead')">{{ t('shell.gallery.bubbleUser') }}</ChatBubble>
        <ChatBubble role="user" state="error">{{ t('shell.gallery.bubbleError') }}</ChatBubble>
      </div>

      <h2 class="h">{{ t('shell.gallery.states') }}</h2>
      <GlassCard pad="0"><EmptyState :whisper="t('shell.gallery.emptyWhisper')" /></GlassCard>
      <GlassCard pad="0"><LoadingState /></GlassCard>
      <GlassCard pad="0"><ErrorState :detail="t('shell.gallery.errorDetail')" /></GlassCard>

      <h2 class="h">{{ t('shell.gallery.overlays') }}</h2>
      <div class="rowx">
        <GlassButton variant="ghost" @click="sheet = true">{{ t('shell.gallery.openSheet') }}</GlassButton>
        <GlassButton variant="ghost" @click="dialog = true">{{ t('shell.gallery.openDialog') }}</GlassButton>
      </div>
    </div>
    <BottomSheet v-model:open="sheet" :title="t('shell.gallery.sheetTitle')">
      <p class="soft">{{ t('shell.gallery.sheetBody') }}</p>
    </BottomSheet>
    <ModalDialog v-model:open="dialog" :title="t('shell.gallery.dialogTitle')" :message="t('shell.gallery.dialogBody')" danger />
  </AppScreen>
</template>

<style scoped>
@layer components {
  .stack { display: flex; flex-direction: column; gap: 12px; padding-bottom: 40px; }
  .h { margin-top: 10px; font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 2px; opacity: 0.8; }
  .rowx { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .between { justify-content: space-between; }
  .big { font-size: 24px; }
  .soft { font-size: 12.5px; line-height: 1.6; opacity: 0.85; }
  .accent { color: var(--accent); }
  .corner { position: absolute; right: -6px; top: -6px; }
  .form { display: flex; flex-direction: column; gap: 14px; }
  .chat { display: flex; flex-direction: column; gap: 10px; }
}
</style>
