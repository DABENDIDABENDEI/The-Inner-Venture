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
    <AppScreen screen="sms-home" feature="sms" :title="t('sms.title')" :scroll="false" back-to="/">
      <template #end>
        <GlassButton variant="round" :aria-label="t('sms.more')"><Icon name="more" /></GlassButton>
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
          <button v-if="tab === 'all' && unreadTotal" type="button" class="float" @click="tab = 'unread'">
            <span class="n">{{ unreadTotal }}</span>{{ t('sms.floatUnread') }}
          </button>
          <button v-if="tab === 'unread' && unreadTotal" type="button" class="float" @click="markAll">{{ t('sms.markAll') }}</button>
          <button type="button" class="fab" :aria-label="t('sms.compose')"><Icon name="plus" /></button>
        </SmsPanel>
      </AsyncBlock>
    </AppScreen>
  </div>
</template>

<style scoped>
@layer features {
  .sms {
    position: relative; height: 100%;
    --sms-line: var(--glass-border); --sms-glow: rgba(160, 185, 255, 0.45); --sms-glow-soft: rgba(120, 150, 255, 0.22);
    --sms-panel: var(--panel-bg); --sms-stick: var(--stick-bg); --sms-ink: var(--text);
    --sms-accent-line: rgba(255, 198, 221, 0.55); --sms-note-bg: rgba(255, 198, 221, 0.08); --sms-note-ink: #FFE3EE;
    --sms-fab: var(--pill-bg); --sms-fab-ink: var(--pill-text);
  }
  .sms[data-state='blocked'] {
    --sms-line: rgba(242, 230, 160, 0.45); --sms-glow: rgba(242, 230, 160, 0.32); --sms-glow-soft: rgba(242, 230, 160, 0.14);
    --sms-panel: rgba(14, 14, 20, 0.8); --sms-stick: rgba(14, 14, 20, 0.82); --sms-ink: #F2E6A0;
    --sms-accent-line: rgba(242, 230, 160, 0.55); --sms-note-bg: rgba(242, 230, 160, 0.07); --sms-note-ink: #F2E6A0;
    --sms-fab: rgba(242, 230, 160, 0.14); --sms-fab-ink: #F2E6A0; color: #E8E6DC;
  }
  .night { position: absolute; inset: 0; background: linear-gradient(180deg, #111116 0%, #1C1C24 50%, #2A2932 100%); }
  .sms :deep(.body) { display: flex; flex-direction: column; margin-top: 0; }
  @container phone (max-height: 450px) { .sms :deep(.banner) { height: 62px; margin-top: 0; } }
  .tabs { margin-top: 14px; }
  .float {
    position: absolute; z-index: 3; left: 50%; bottom: 22px; transform: translateX(-50%); height: 40px; padding: 0 16px 0 12px;
    border: 1px solid rgba(255, 198, 221, 0.7); border-radius: 20px; display: flex; align-items: center; gap: 8px; white-space: nowrap;
    background: linear-gradient(140deg, rgba(255, 143, 184, 0.32), rgba(120, 90, 160, 0.38)); color: #FFF3F8; font-size: 12.5px; font-weight: var(--weight-regular);
    box-shadow: 0 0 1px rgba(255, 220, 235, 0.9), 0 0 12px rgba(255, 143, 184, 0.55), 0 0 28px rgba(255, 143, 184, 0.25);
    backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
  }
  .n { min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: var(--badge-bg); color: var(--badge-text); font-size: 11px; line-height: 20px; text-shadow: none; }
  .fab {
    position: absolute; z-index: 3; right: 14px; bottom: 14px; width: 56px; height: 56px; border-radius: 50%;
    border: 1px solid var(--sms-line); background: var(--sms-fab); color: var(--sms-fab-ink); display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 0 5px rgba(255, 255, 255, 0.06), 0 0 18px var(--sms-glow);
  }
}
</style>
