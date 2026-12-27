<script setup lang="ts">
// 輸入列下面的回覆建議：點文字放進輸入框，點右邊的箭頭直接送出。
import { useI18n } from '@/core/i18n'
import { GlassButton, Icon } from '@/ui'

defineProps<{ list: string[]; state: 'waiting' | 'setup' | 'thinking' | 'failed' | 'ready' | 'empty' }>()
defineEmits<{ pick: [text: string]; send: [text: string]; refresh: []; settings: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="ideas" role="group" :aria-label="t('chat.ideas.title')" :data-state="state">
    <header>
      <span>{{ t('chat.ideas.title') }}</span>
      <button v-if="list.length" type="button" data-act="refresh" :disabled="state === 'thinking'" @click="$emit('refresh')"><Icon name="refresh" :size="15" />{{ t('chat.ideas.again') }}</button>
      <button type="button" class="gear" :aria-label="t('chat.ideas.settings')" @click="$emit('settings')"><Icon name="gear" :size="18" /></button>
    </header>
    <ul v-if="state === 'ready'">
      <li v-for="text in list" :key="text">
        <button type="button" class="text" @click="$emit('pick', text)">{{ text }}</button>
        <button type="button" class="go" :aria-label="t('chat.ideas.send', { text })" @click="$emit('send', text)"><Icon name="send" :size="18" /></button>
      </li>
    </ul>
    <div v-else class="note">
      <p v-if="state !== 'empty'" :role="state === 'failed' ? 'alert' : 'status'">{{ t(`chat.ideas.${state}`) }}</p>
      <RouterLink v-if="state === 'setup'" to="/settings/api">{{ t('chat.setup') }}</RouterLink>
      <GlassButton v-else-if="state === 'failed' || state === 'empty'" size="sm" @click="$emit('refresh')">{{ t(state === 'failed' ? 'common.retry' : 'chat.ideas.make') }}</GlassButton>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .ideas { height: 100%; display: flex; flex-direction: column; color: var(--text); }
  header { flex: none; display: flex; align-items: center; gap: 4px; height: 40px; padding-left: 2px; font-size: 12.5px; color: var(--text-soft); }
  header span { flex: 1; }
  header button { height: 40px; padding: 0 8px; display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; color: inherit; }
  header button:hover { color: var(--text); }
  .gear { width: 40px; justify-content: center; margin-right: -8px; }
  ul { flex: 1; min-height: 0; margin: 0; padding: 0 0 8px; list-style: none; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; display: flex; flex-direction: column; gap: 8px; }
  ul::-webkit-scrollbar { display: none; }
  li { flex: none; display: flex; align-items: stretch; border-radius: 14px; background: var(--room-field, var(--ghost-bg)); }
  .text { flex: 1; min-width: 0; min-height: 44px; padding: 10px 0 10px 14px; text-align: start; font-size: 14px; line-height: 1.55; overflow-wrap: anywhere; color: inherit; }
  .go { flex: none; width: 46px; display: grid; place-items: center; color: var(--text-soft); }
  .go:hover { color: var(--accent); }
  .note { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding-bottom: 24px; font-size: 13px; color: var(--text-soft); }
  .note a { color: inherit; min-height: 34px; }
}
</style>
