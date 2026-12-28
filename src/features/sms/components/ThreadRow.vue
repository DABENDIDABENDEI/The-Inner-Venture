<script setup lang="ts">
import { computed } from 'vue'
import { useI18n, formatTime } from '@/core/i18n'
import { AvatarBlob, Icon, type IconName } from '@/ui'
import type { SmsThread } from '../types'

const props = defineProps<{ thread: SmsThread }>()
const emit = defineEmits<{ open: []; unblock: [] }>()
const { t } = useI18n()
const at = computed(() => new Date(props.thread.at))
const time = computed(() => (props.thread.blockedAt
  ? t('sms.blockedAt', { date: `${at.value.getMonth() + 1}/${at.value.getDate()}` })
  : formatTime(at.value)))
const state = computed(() => (props.thread.blockedAt ? 'blocked' : props.thread.unread ? 'unread' : 'read'))
const preview = computed(() => (props.thread.held > 1 ? t('sms.held', { n: props.thread.held }) : props.thread.last))
</script>

<template>
  <div class="row" data-part="list-row" :data-state="state">
    <button type="button" class="hit" :data-thread="thread.id" @click="emit('open')">
      <span class="av">
        <span v-if="thread.notice" class="sign" data-part="avatar"><Icon :name="(thread.notice as IconName)" :size="22" /></span>
        <AvatarBlob v-else :seed="thread.seed" :asset-id="thread.avatarId" :muted="!!thread.blockedAt" />
        <span v-if="thread.unread" class="badge" data-part="badge" :aria-label="t('sms.unreadAria', { n: thread.unread })">{{ thread.unread }}</span>
      </span>
      <span class="main">
        <span class="name">{{ thread.name }}</span>
        <span class="pv">{{ preview }}</span>
      </span>
    </button>
    <span class="side">
      <span class="time">{{ time }}</span>
      <button v-if="thread.blockedAt" type="button" class="unblock" @click="emit('unblock')">{{ t('sms.unblock') }}</button>
    </span>
  </div>
</template>

<style scoped>
@layer features {
  .row {
    margin-top: 10px; min-height: 72px; padding: 0 var(--card-inset); border-radius: 18px; display: flex; align-items: center; gap: 8px;
    background: var(--row-bg); border: 1px solid var(--row-border);
  }
  .row[data-state='unread'] { background: var(--unread-bg); border-color: rgb(var(--rose-soft-rgb) / 0.45); box-shadow: inset 3px 0 0 var(--badge-bg), 0 0 14px rgb(var(--rose-rgb) / 0.18); }
  .row[data-state='blocked'] { background: rgb(var(--lemon-rgb) / 0.04); border: 1px dashed rgb(var(--lemon-rgb) / 0.3); }
  .hit { flex: 1; min-width: 0; min-height: 64px; display: flex; align-items: center; gap: 12px; text-align: left; }
  @media (hover: hover) {
    .row:has(.hit:hover) { border-color: var(--text); }
  }
  .av { position: relative; flex: none; }
  .sign { width: 46px; height: 46px; display: grid; place-items: center; border-radius: 30%; border: 1px solid var(--glass-border); background: var(--round-btn-bg); }
  .badge {
    position: absolute; right: -6px; top: -6px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px;
    border: 1.5px solid var(--glass-solid); background: var(--badge-bg); color: var(--badge-text); font-size: 11px; line-height: 17px;
    text-align: center; text-shadow: none; box-shadow: 0 0 10px rgb(var(--rose-rgb) / 0.85);
  }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .name { font-size: 15px; font-weight: var(--weight-regular); line-height: 1.4; }
  .pv { font-size: 12px; line-height: 1.45; opacity: 0.94; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row[data-state='unread'] .pv { opacity: 1; }
  .row[data-state='blocked'] .pv { opacity: 0.5; text-decoration: line-through; text-decoration-color: rgb(var(--lemon-rgb) / 0.4); }
  .side { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
  .time { font-size: 12px; opacity: 0.65; }
  .row[data-state='unread'] .time { color: var(--accent); opacity: 1; }
  .row[data-state='blocked'] .time { color: rgb(var(--lemon-rgb)); opacity: 0.7; }
  .unblock { height: 26px; padding: 0 10px; border: 1px solid rgb(var(--lemon-rgb) / 0.6); border-radius: 13px; background: rgb(var(--lemon-rgb) / 0.1); color: rgb(var(--lemon-rgb)); font-size: 11px; }
}
</style>
