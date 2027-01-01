<script setup lang="ts">
// 聊天設定的頁首：一支老式小手機，畫面裡是你和他的迷你對話。
// 備註名寫在他的泡泡裡，你的身分在你的泡泡裡，最下面兩顆軟鍵是提示詞組和置頂。訊號格＝有沒有設定 API。
import { aiReady } from '@/core/ai'
import type { Me } from '@/core/identity'
import { useI18n, labeled } from '@/core/i18n'
import { AvatarBlob, ChatBubble, GlassCard, Icon } from '@/ui'
import type { ChatContact } from '../types'

defineProps<{ contact: ChatContact; me?: Me; nickname: string; preset?: string; pinned: boolean }>()
defineEmits<{ rename: [name: string]; 'pick-me': []; 'pick-preset': []; pin: [on: boolean] }>()
const { t } = useI18n()
</script>

<template>
  <GlassCard radius="card" pad="0" class="pocket">
    <header>
      <span class="side" :data-state="aiReady ? 'on' : 'off'" aria-hidden="true"><Icon name="signal" :size="18" :stroke-width="2.4" /><Icon name="mail" :size="16" /></span>
      <h2>{{ contact.name }}</h2>
      <span class="side end" aria-hidden="true"><Icon name="battery" :size="22" /></span>
    </header>
    <div class="view">
      <RouterLink v-if="!aiReady" to="/settings/api" class="note">{{ t('chat.settings.signal') }}</RouterLink>
      <p v-else-if="contact.status" class="note">{{ contact.status }}</p>
      <div class="line">
        <AvatarBlob :seed="contact.seed" :asset-id="contact.avatarId" :size="56" shape="round" />
        <div class="say">
          <span class="who">{{ t('chat.settings.nickname') }} · {{ t('chat.settings.nicknameHint') }}</span>
          <ChatBubble class="talk" data-set="nickname">
            <input :value="nickname" :placeholder="t('chat.settings.nicknameAsk')" :aria-label="t('chat.settings.nickname')" @input="$emit('rename', ($event.target as HTMLInputElement).value)">
            <Icon name="heart" :size="17" class="sticker" />
          </ChatBubble>
        </div>
      </div>
      <button v-if="me" type="button" class="line mine" data-role="me" :aria-label="labeled(t('chat.settings.persona'), me.name)" @click="$emit('pick-me')">
        <span class="say">
          <span class="who">{{ t('chat.settings.meLabel') }}</span>
          <ChatBubble role="user" class="talk">
            <span class="name">{{ t('chat.settings.meIs', { name: me.name }) }}</span><Icon name="swap" :size="15" />
            <Icon name="sparkle" :size="19" class="sticker" />
          </ChatBubble>
        </span>
        <AvatarBlob :seed="me.seed" :asset-id="me.avatarId" :size="56" shape="round" />
      </button>
    </div>
    <footer>
      <button v-if="preset" type="button" data-set="preset" @click="$emit('pick-preset')">
        <Icon name="bulb" :size="17" /><span class="key"><small>{{ t('chat.settings.presetShort') }}</small>{{ preset }}</span>
      </button>
      <button type="button" data-set="pin" :aria-pressed="pinned" :aria-label="t('chat.settings.pin')" @click="$emit('pin', !pinned)">
        <Icon name="pin" :size="17" /><span class="key"><small>{{ t('chat.settings.pin') }}</small>{{ t(pinned ? 'chat.settings.pinned' : 'chat.settings.unpinned') }}</span>
      </button>
    </footer>
  </GlassCard>
</template>

<style scoped>
@layer features {
  .pocket { overflow: hidden; border-width: 1.5px; }
  header { min-height: 38px; padding: 0 16px; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--hairline); background: var(--ghost-bg); }
  h2 { flex: 2; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: center; font-size: 15px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .side { flex: 1; display: flex; align-items: center; gap: 6px; }
  .side.end { justify-content: flex-end; }
  .side[data-state='off'] :first-child { opacity: 0.35; }
  .view { padding: 10px 14px 16px; display: flex; flex-direction: column; gap: 10px; background: linear-gradient(180deg, var(--accent-soft), transparent 85%); }
  .note { align-self: center; min-height: 24px; display: flex; align-items: center; font-size: 12px; color: var(--text-soft); }
  .line { width: 100%; display: flex; align-items: flex-end; gap: 10px; color: inherit; text-align: start; }
  .mine { justify-content: flex-end; }
  .say { flex: 0 1 auto; min-width: 0; max-width: 76%; display: flex; flex-direction: column; gap: 4px; }
  .who { padding: 0 6px; font-size: 11.5px; color: var(--text-soft); }
  .mine .who { text-align: end; }
  .talk { max-width: 100%; }
  .talk :deep([data-part='bubble']) { position: relative; max-width: 100%; min-height: 44px; display: flex; align-items: center; gap: 8px; white-space: nowrap; }
  input { width: 11em; max-width: 100%; min-width: 0; height: 26px; border: 0; outline: none; background: none; color: inherit; font-size: 15px; text-shadow: none; }
  input::placeholder { color: inherit; opacity: 0.65; }
  .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  /* 貼在泡泡角上的小貼紙。 */
  .sticker { position: absolute; top: -8px; right: -7px; fill: var(--accent); color: var(--text); }
  .mine .sticker { right: auto; left: -8px; }
  footer { display: flex; border-top: 1px solid var(--hairline); background: var(--ghost-bg); }
  footer button { flex: 1 1 0; min-width: 0; min-height: 52px; padding: 6px 14px; display: flex; align-items: center; justify-content: center; gap: 10px; text-align: start; }
  footer button + button { border-inline-start: 1px solid var(--hairline); }
  footer button:active { background: var(--accent-soft); }
  [aria-pressed='true'] .icon { fill: var(--accent); }
  .key { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13.5px; line-height: 1.35; }
  small { display: block; font-size: 11px; color: var(--text-soft); }
  @media (hover: hover) { footer button:hover, .mine:hover .talk { opacity: 0.85; } }
}
</style>
