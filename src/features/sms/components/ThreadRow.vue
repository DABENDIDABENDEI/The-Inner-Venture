<script setup lang="ts">
import { computed } from 'vue'
import { useI18n, formatTime } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import type { SmsThread } from '../types'

const props = defineProps<{ thread: SmsThread }>()
const emit = defineEmits<{ open: []; unblock: [] }>()
const { t } = useI18n()
const at = computed(() => new Date(props.thread.at))
const time = computed(() => (props.thread.blocked
  ? t('sms.blockedAt', { date: `${at.value.getMonth() + 1}/${at.value.getDate()}` })
  : formatTime(at.value)))
const state = computed(() => (props.thread.blocked ? 'blocked' : props.thread.unread ? 'unread' : 'read'))
</script>

<template>
  <div class="row" data-part="list-row" :data-state="state">
    <button type="button" class="hit" :disabled="thread.blocked" @click="emit('open')">
      <span class="av">
        <AvatarBlob :seed="thread.avatarSeed" :muted="thread.blocked" />
        <span v-if="thread.unread" class="badge" data-part="badge" :aria-label="t('sms.unreadAria', { n: thread.unread })">{{ thread.unread }}</span>
      </span>
      <span class="main">
        <span class="name">{{ thread.name }}</span>
        <span class="pv">{{ thread.preview }}</span>
      </span>
    </button>
    <span class="side">
      <span class="time">{{ time }}</span>
      <button v-if="thread.blocked" type="button" class="unblock" @click="emit('unblock')">{{ t('sms.unblock') }}</button>
    </span>
  </div>
</template>

<style scoped>
@layer features {
  .row {
    margin-top: 4px; min-height: 66px; padding: 0 12px 0 10px; border-radius: 18px; display: flex; align-items: center; gap: 8px;
    background: var(--row-bg); border: 1px solid var(--row-border);
  }
  .row[data-state='unread'] { background: rgba(232, 241, 242, 0.12); border-color: rgba(255, 198, 221, 0.45); box-shadow: inset 3px 0 0 var(--badge-bg), 0 0 14px rgba(255, 143, 184, 0.18); }
  .row[data-state='blocked'] { background: rgba(242, 230, 160, 0.04); border: 1px dashed rgba(242, 230, 160, 0.3); }
  .hit { flex: 1; min-width: 0; min-height: 64px; display: flex; align-items: center; gap: 12px; text-align: left; }
  .hit:disabled { cursor: default; }
  .av { position: relative; flex: none; }
  .badge {
    position: absolute; right: -6px; top: -6px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px;
    border: 1.5px solid #18224E; background: var(--badge-bg); color: var(--badge-text); font-size: 11px; line-height: 17px;
    text-align: center; text-shadow: none; box-shadow: 0 0 10px rgba(255, 143, 184, 0.85);
  }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .name { font-size: 15px; font-weight: var(--weight-regular); line-height: 1.4; }
  .pv { font-size: 12px; line-height: 1.45; opacity: 0.7; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row[data-state='unread'] .pv { color: var(--accent); opacity: 1; }
  .row[data-state='blocked'] .pv { opacity: 0.5; text-decoration: line-through; text-decoration-color: rgba(242, 230, 160, 0.4); }
  .side { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
  .time { font-size: 12px; opacity: 0.65; }
  .row[data-state='unread'] .time { color: var(--accent); opacity: 1; }
  .row[data-state='blocked'] .time { color: #F2E6A0; opacity: 0.7; }
  .unblock { height: 26px; padding: 0 10px; border: 1px solid rgba(242, 230, 160, 0.6); border-radius: 13px; background: rgba(242, 230, 160, 0.1); color: #F2E6A0; font-size: 11px; }
}
</style>
