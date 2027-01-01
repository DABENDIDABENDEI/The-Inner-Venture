<script setup lang="ts">
// 短信首頁：左邊是你的名字，右上角的頭像和下面的資料夾連在一起，點了換身分。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, FloatButton, FolderBox, GlassButton, Icon, IdentitySheet, MenuSheet, type FolderTab, type MenuItem } from '@/ui'
import ComposeSheet from '../components/ComposeSheet.vue'
import MyCorner from '../components/MyCorner.vue'
import SmsPanel from '../components/SmsPanel.vue'
import { useSmsHome } from '../composables/useSmsHome'

const { t } = useI18n()
const { tab, me, own, all, loading, error, reload, unreadList, blockedList, unreadTotal, groups, markAll, unblock, open, become } = useSmsHome()
const composing = ref(false)
const switching = ref(false)
const menu = ref(false)
const blocked = computed(() => tab.value === 'blocked')
const tabs = computed<FolderTab[]>(() => [
  { id: 'all', icon: 'eye', label: t('sms.tabs.all') },
  { id: 'unread', icon: 'eye-closed', label: t('sms.tabs.unread'), count: unreadTotal.value },
  { id: 'blocked', icon: 'eye-off', label: t('sms.tabs.blocked'), danger: true },
])
const actions = computed<MenuItem[]>(() => [
  { id: 'read', icon: 'check', label: t('sms.markAll'), off: !unreadTotal.value },
  { id: 'me', icon: 'user', label: t('common.person.me'), note: me.value?.name },
])
const sub = computed(() => {
  if (blocked.value) return t('sms.subBlocked', { n: blockedList.value.length })
  return unreadTotal.value ? t('sms.subUnread', { n: unreadTotal.value, people: unreadList.value.length }) : t('sms.subRead')
})
function follow(): void { switching.value = false; void become('') }
function run(id: string): void { if (id === 'read') void markAll(); else switching.value = true }
</script>

<template>
  <div class="sms" :data-state="blocked ? 'blocked' : 'normal'">
    <span v-if="blocked" class="night" aria-hidden="true" />
    <AppScreen screen="sms-home" class="inbox" feature="sms" :title="t('sms.title')" :scroll="false" back-to="/">
      <template #end>
        <GlassButton variant="round" :aria-label="t('common.more')" @click="menu = true"><Icon name="more" /></GlassButton>
      </template>
      <AsyncBlock :loading="loading" :error="error" @retry="reload">
        <FolderBox v-model="tab" class="folder" :items="tabs" :label="t('sms.tabsLabel')" icons side>
          <template #head><div class="who"><span class="name">{{ me?.name }}</span><span class="sub">{{ sub }}</span></div></template>
          <template #corner><MyCorner :me="me" :muted="blocked" @click="switching = true" /></template>
          <SmsPanel :groups="groups" :note="blocked ? t('sms.noteBlocked') : ''" :blocked="blocked" @open="open" @unblock="unblock">
            <button v-if="tab === 'unread' && unreadTotal" type="button" class="notice" @click="markAll">{{ t('sms.markAll') }}</button>
          </SmsPanel>
          <FloatButton v-if="!blocked" icon="plus" :label="t('sms.compose')" data-act="compose" @click="composing = true" />
        </FolderBox>
      </AsyncBlock>
      <ComposeSheet v-model:open="composing" :threads="all" :me="me" @pick="open" @me="switching = true" />
      <IdentitySheet v-model:open="switching" :current="me?.id" :hint="t('sms.me.hint')" @pick="become($event.id)">
        <GlassButton v-if="own" variant="ghost" block data-act="follow" @click="follow">{{ t('sms.me.follow') }}</GlassButton>
      </IdentitySheet>
      <MenuSheet v-model:open="menu" :title="t('sms.title')" :items="actions" @pick="run" />
    </AppScreen>
  </div>
</template>

<style scoped>
@layer features {
  .sms {
    position: relative; height: 100%;
    --sms-accent-line: rgb(var(--rose-soft-rgb) / 0.55); --sms-note-bg: rgb(var(--rose-soft-rgb) / 0.08); --sms-note-ink: var(--text); --sms-stick: var(--stick-bg);
  }
  .inbox { max-width: 960px; margin-inline: auto; }
  /* 深夜場景不分日夜、不分套組，都是深色底配淺色字。 */
  .sms[data-state='blocked'] .inbox {
    --lemon-rgb: var(--blocked-rgb); --ink-rgb: 255 255 255; --line-rgb: 255 255 255;
    --text: var(--blocked-text); --text-soft: var(--blocked-text); --text-faint: var(--blocked-text); --round-btn-bg: rgb(var(--ink-rgb) / 10%); --ghost-border: rgb(var(--ink-rgb) / 30%); --row-bg: transparent; --ghost-bg: transparent;
    --folder-bg: var(--blocked-panel); --folder-line: rgb(var(--lemon-rgb) / 0.45); --folder-ink: rgb(var(--lemon-rgb)); --sms-stick: var(--blocked-panel);
    --sms-accent-line: rgb(var(--lemon-rgb) / 0.55); --sms-note-bg: rgb(var(--lemon-rgb) / 0.07); --sms-note-ink: rgb(var(--lemon-rgb));
    color: var(--text);
  }
  .night { position: absolute; inset: 0; background: var(--blocked-bg); }
  .sms :deep(.body) { display: flex; flex-direction: column; margin-top: 0; }
  .folder { flex: 1; min-height: 0; --folder-side: 240px; }
  .who { min-width: 0; padding: 8px 2px 14px; display: flex; flex-direction: column; gap: 2px; }
  .name { font-size: 21px; font-weight: 600; line-height: 1.35; letter-spacing: 0.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-size: 12px; line-height: 1.5; color: var(--text-soft); }
  @container phone (max-height: 450px) { .who { padding-bottom: 4px; } .sub { display: none; } }
  .notice {
    align-self: center; flex: none; display: flex; align-items: center; margin: 8px 76px 16px; padding: 0 16px; min-height: 40px; border-radius: var(--radius-pill);
    border: 1px solid var(--sms-accent-line); background: var(--sms-note-bg); font-size: 13px;
  }
  @media (hover: hover) { .notice:hover { background: var(--accent-soft); } }
  @container phone (min-width: 1000px) { .inbox { max-width: 1120px; } .sms :deep(.body) { margin-top: 12px; } }
}
</style>
