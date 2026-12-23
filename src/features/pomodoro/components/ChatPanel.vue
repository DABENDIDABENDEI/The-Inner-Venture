<script setup lang="ts">
import { ref } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, ChatBubble, Icon, OverlayLayer, useEscape } from '@/ui'
import type { PomoChatLine } from '../types'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ lines: PomoChatLine[]; name: string; seed: number; assetId?: string; characterId?: string }>()
const emit = defineEmits<{ send: [string] }>()
const { t } = useI18n()
const draft = ref('')
useEscape(open)

function submit(): void {
  emit('send', draft.value)
  draft.value = ''
}
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="layer">
      <button type="button" class="dim" :aria-label="t('common.close')" @click="open = false" />
      <section role="dialog" aria-modal="true" class="panel" :aria-label="t('pomodoro.chat.with', { name })">
        <header class="head" data-sheet-handle>
          <AvatarBlob :seed="seed" :asset-id="assetId" :size="32" shape="round" />
          <div class="who"><div class="name">{{ name }}</div><div class="status">{{ t('pomodoro.chat.status') }}</div></div>
          <RouterLink v-if="characterId && isUsable('chat')" class="room" :to="featureRoute('chat', 'room', { with: characterId })">{{ t('pomodoro.chat.room') }}</RouterLink>
          <button type="button" class="close" :aria-label="t('pomodoro.chat.close')" @click="open = false"><Icon name="down" /></button>
        </header>
        <div class="msgs" role="log">
          <ChatBubble v-for="m in lines" :key="m.id" :role="m.from === 'me' ? 'user' : 'char'" :meta="m.time">{{ m.text }}</ChatBubble>
        </div>
        <form class="form" @submit.prevent="submit">
          <input v-model="draft" class="input" :placeholder="t('pomodoro.chat.placeholder')" :aria-label="t('pomodoro.chat.reply', { name })" />
          <button type="submit" class="send" :aria-label="t('pomodoro.chat.send')"><Icon name="send" :size="20" /></button>
        </form>
      </section>
    </div>
  </OverlayLayer>
</template>

<style scoped>
@layer features {
  .layer { position: absolute; inset: 0; z-index: 10; }
  .dim { position: absolute; inset: 0; width: 100%; background: var(--scrim); }
  .panel {
    position: absolute; left: 14px; right: 14px; bottom: calc(104px + var(--safe-bottom)); height: min(470px, 62%); padding: 14px 14px 12px; border-radius: 30px; display: flex; flex-direction: column; gap: 10px;
    border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  @container phone (max-height: 560px) { .panel { bottom: calc(8px + var(--safe-bottom)); height: calc(100% - var(--safe-top) - var(--safe-bottom) - 16px); } }
  .head { display: flex; align-items: center; gap: 10px; }
  .who { flex: 1; min-width: 0; }
  .name { font-size: 14px; font-weight: var(--weight-regular); }
  .status { font-size: 10.5px; opacity: 0.75; }
  .room { flex: none; min-height: 34px; display: flex; align-items: center; padding: 0 12px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); color: inherit; font-size: 12.5px; text-decoration: none; }
  .close { width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; }
  .msgs { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; gap: 10px; }
  .form { display: flex; gap: 8px; }
  .input { flex: 1; min-width: 0; height: 44px; padding: 0 16px; border-radius: 22px; border: 1px solid var(--glass-border); background: var(--ghost-bg); outline: none; font-size: 14px; }
  .send { width: 44px; height: 44px; flex: none; border-radius: 50%; background: var(--pill-bg); color: var(--pill-text); display: flex; align-items: center; justify-content: center; }
}
</style>
