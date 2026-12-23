<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, GlassButton, Icon } from '@/ui'
import FolderTabs from '../components/FolderTabs.vue'
import ProfileBanner from '../components/ProfileBanner.vue'
import SmsPanel from '../components/SmsPanel.vue'
import { useSmsHome } from '../composables/useSmsHome'

const { t } = useI18n()
const { tab, profile, loading, error, reload, unreadList, blockedList, unreadTotal, groups, markAll, unblock, open } = useSmsHome()
const blocked = computed(() => tab.value === 'blocked')
const sub = computed(() => {
  if (blocked.value) return t('sms.subBlocked', { n: blockedList.value.length })
  return unreadTotal.value ? t('sms.subUnread', { n: unreadTotal.value, people: unreadList.value.length }) : t('sms.subRead')
})
const note = computed(() => (tab.value === 'unread' ? t('sms.noteUnread') : blocked.value ? t('sms.noteBlocked', { n: blockedList.value.length }) : ''))
</script>

<template>
  <div class="sms" :data-state="blocked ? 'blocked' : 'normal'">
    <span v-if="blocked" class="night" aria-hidden="true" />
    <AppScreen screen="sms-home" class="inbox" feature="sms" :title="t('sms.title')" :scroll="false" back-to="/">
      <template #end>
        <div class="actions">
          <GlassButton disabled variant="round" :aria-label="t('sms.compose')"><Icon name="plus" /></GlassButton>
          <GlassButton disabled variant="round" :aria-label="t('sms.more')"><Icon name="more" /></GlassButton>
        </div>
      </template>
      <template #top>
        <ProfileBanner
          :motto="blocked ? t('sms.blockedMotto') : profile?.motto ?? ''" :sub="sub"
          :avatar-seed="profile?.avatarSeed ?? 0" :muted="blocked"
        />
        <FolderTabs v-model="tab" :unread="unreadTotal" class="tabs" />
      </template>
      <AsyncBlock :loading="loading && !groups.length" :error="error" @retry="reload">
        <SmsPanel :groups="groups" :note="note" :blocked="blocked" :first="tab === 'all'" @open="open" @unblock="unblock">
          <button v-if="tab === 'all' && unreadTotal" type="button" class="notice" @click="tab = 'unread'">
            <span class="n">{{ unreadTotal }}</span>{{ t('sms.floatUnread') }}
          </button>
          <button v-if="tab === 'unread' && unreadTotal" type="button" class="notice" @click="markAll">{{ t('sms.markAll') }}</button>
        </SmsPanel>
      </AsyncBlock>
    </AppScreen>
  </div>
</template>

<style scoped>
@layer features {
  .sms {
    position: relative; height: 100%;
    --sms-glow-soft: var(--hairline);
    --sms-ink: var(--text);
    --sms-accent-line: rgb(var(--rose-soft-rgb) / 0.55); --sms-note-bg: rgb(var(--rose-soft-rgb) / 0.08); --sms-note-ink: var(--text);
  }
  .inbox { max-width: 960px; margin-inline: auto; }
  .sms[data-state='normal'] .inbox {
    --sms-line: var(--glass-border); --sms-panel: var(--panel-bg); --sms-stick: var(--stick-bg);
  }
  .sms[data-state='blocked'] {
    --sms-panel: var(--blocked-panel); --sms-stick: var(--blocked-panel);
  }
  /* 深夜場景不分日夜、不分套組，都是深色底配淺色字。 */
  .sms[data-state='blocked'] .inbox {
    --lemon-rgb: var(--blocked-rgb); --ink-rgb: 255 255 255; --line-rgb: 255 255 255;
    --text: var(--blocked-text); --text-faint: var(--blocked-text); --round-btn-bg: rgb(var(--ink-rgb) / 10%); --ghost-border: rgb(var(--ink-rgb) / 30%); --row-bg: transparent; --ghost-bg: transparent;
    --sms-line: rgb(var(--lemon-rgb) / 0.45); --sms-glow-soft: rgb(var(--lemon-rgb) / 0.14); --sms-ink: rgb(var(--lemon-rgb));
    --sms-accent-line: rgb(var(--lemon-rgb) / 0.55); --sms-note-bg: rgb(var(--lemon-rgb) / 0.07); --sms-note-ink: rgb(var(--lemon-rgb));
    color: var(--text);
  }
  .night { position: absolute; inset: 0; background: var(--blocked-bg); }
  .sms :deep(.body) { display: flex; flex-direction: column; margin-top: 0; }
  @container phone (max-height: 450px) { .sms :deep(.banner) { height: 62px; margin-top: 0; } }
  .actions { display: flex; align-items: center; gap: 8px; }
  .tabs { margin-top: 14px; }
  .notice {
    align-self: center; flex: none; display: flex; align-items: center; gap: 8px;
    margin: 8px 12px 12px; padding: 0 16px; min-height: 40px; border-radius: var(--radius-pill);
    border: 1px solid var(--sms-accent-line); background: var(--sms-note-bg); font-size: 13px;
  }
  @media (hover: hover) { .notice:hover { background: var(--accent-soft); } }
  .n { min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: var(--badge-bg); color: var(--badge-text); font-size: 11px; line-height: 20px; text-shadow: none; }
  /* 電腦：左邊是自己和分頁，右邊整塊都是訊息。 */
  @container phone (min-width: 1000px) {
    .inbox { max-width: 1120px; display: grid; grid-template: auto auto minmax(0, 1fr) / 264px minmax(0, 1fr); column-gap: 24px; }
    .inbox > :deep([data-part='top-bar']) { grid-column: 1 / -1; }
    .inbox > :deep(.body) { grid-area: 2 / 2 / 4 / 3; margin-top: 12px; }
    .inbox > :deep(.banner) { grid-area: 2 / 1; height: auto; min-height: 64px; margin-top: 12px; }
    .tabs { grid-area: 3 / 1; }
  }
}
</style>
