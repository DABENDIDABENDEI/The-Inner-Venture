<script setup lang="ts">
import { useI18n, formatTime } from '@/core/i18n'
import { AppScreen, AsyncBlock, ChatBubble } from '@/ui'
import Composer from '../components/Composer.vue'
import { useThread } from '../composables/useThread'

const { t } = useI18n()
const { thread, messages, draft, loading, error, reload, send } = useThread()
</script>

<template>
  <AppScreen screen="sms-thread" feature="sms" :title="thread?.name ?? t('sms.title')">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <div class="list">
        <ChatBubble
          v-for="(m, i) in messages" :key="m.id" :role="m.from === 'me' ? 'user' : 'char'"
          :meta="i === messages.length - 1 && m.from === 'me' ? t('sms.thread.read') : formatTime(new Date(m.at))"
        >{{ m.text }}</ChatBubble>
      </div>
    </AsyncBlock>
    <template #bottom>
      <Composer v-model="draft" class="composer" :placeholder="t('sms.thread.placeholder')" :send-label="t('sms.thread.send')" @send="send" />
    </template>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; gap: 10px; padding: 8px 0 16px; }
  .composer { margin-top: 8px; }
}
</style>
