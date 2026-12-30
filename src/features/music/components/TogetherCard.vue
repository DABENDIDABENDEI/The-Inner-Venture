<script setup lang="ts">
// 「一起聽」浮出卡：兩個人的頭像連在一起、這次聽了多久、邊聽邊聊。點他的頭像換人。
import { useI18n } from '@/core/i18n'
import { featureRoute, isUsable } from '@/core/feature'
import { AvatarBlob, Icon, OverlayLayer, useEscape } from '@/ui'
import IconBtn from './IconBtn.vue'
import type { Together } from '../types'
import { mmss } from '../logic/text'
const open = defineModel<boolean>('open', { required: true })
defineProps<{ info: Together; title?: string; seconds: number }>()
const emit = defineEmits<{ invite: []; end: [] }>()
const { t } = useI18n()
useEscape(open)
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="scrim" aria-hidden="true" @click="open = false" />
    <section class="card" role="dialog" aria-modal="true" :aria-label="t('music.player.together')" data-part="together">
      <div class="top">
        <IconBtn icon="users" :label="t('music.together.invite')" @click="emit('invite')" />
        <span class="ttl">{{ title ? t('music.together.label', { title }) : t('music.together.nothing') }}</span>
        <IconBtn icon="close" :label="t('common.close')" @click="open = false" />
      </div>
      <div class="details">
        <div class="pair">
          <div class="side"><span class="ava"><AvatarBlob :seed="info.me?.seed" :asset-id="info.me?.avatarId" :size="64" shape="round" /></span><span class="name">{{ info.me?.name }}</span></div>
          <span class="link" aria-hidden="true"><i /><Icon name="link" :size="18" /><i /></span>
          <div class="side"><button type="button" class="ava" data-role="companion" :aria-label="t('music.together.invite')" @click="emit('invite')"><AvatarBlob :seed="info.partner?.seed" :asset-id="info.partner?.avatarId" :size="64" shape="round" /></button><span class="name">{{ info.partner?.name }}</span></div>
        </div>
        <div class="clock" :aria-label="t('music.together.session')">{{ mmss(seconds) }}</div>
        <span class="sum">{{ t('music.together.minutes', { n: info.minutes + Math.floor(seconds / 60) }) }}</span>
      </div>
      <RouterLink v-if="isUsable('chat')" class="chat" :to="info.partner ? featureRoute('chat', 'room', { with: info.partner.id }) : featureRoute('chat')"><Icon name="chat" :size="16" />{{ t('music.together.chat') }}</RouterLink>
      <button type="button" class="end" @click="emit('end')">{{ t('music.together.end') }}</button>
    </section>
  </OverlayLayer>
</template>

<style scoped>
@layer features {
  .scrim { position: absolute; inset: 0; z-index: 4; background: var(--scrim); }
  .card {
    position: absolute; z-index: 5; left: 20px; right: 20px; top: max(var(--safe-top), min(250px, 100% - var(--safe-bottom) - 370px)); max-height: calc(100% - var(--safe-top) - var(--safe-bottom)); padding: 16px 18px 18px; border-radius: 28px;
    border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    display: flex; flex-direction: column; align-items: center; gap: 12px;
  }
  .details { display: flex; flex-direction: column; align-items: center; gap: 12px; min-height: 0; overflow-y: auto; width: 100%; }
  .details > *, .chat, .top, .end { flex: none; }
  .end { min-height: 40px; margin: -6px 0 -8px; padding: 0 16px; font-size: 12.5px; color: inherit; opacity: 0.85; }
  .top { width: 100%; display: flex; align-items: center; justify-content: space-between; }
  .ttl { min-width: 0; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .pair { display: flex; align-items: flex-start; gap: 4px; padding-top: 14px; }
  .side { width: 92px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .ava { width: 64px; height: 64px; border-radius: 50%; box-shadow: 0 0 14px rgb(var(--halo-rgb) / 0.7); }
  .link { height: 64px; display: flex; align-items: center; gap: 4px; color: var(--accent); }
  .link i { width: 18px; height: 1px; background: rgb(var(--rose-soft-rgb) / 0.6); }
  .name { max-width: 100%; font-size: 11.5px; opacity: 0.85; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .clock { height: 30px; padding: 0 22px; border-radius: 15px; background: rgb(var(--well-rgb) / 0.6); border: 1px solid rgb(var(--line-rgb) / 0.35); font-size: 15px; line-height: 30px; letter-spacing: 2px; color: var(--text); }
  .sum { font-size: 11.5px; opacity: 0.8; }
  .chat {
    height: 40px; padding: 0 18px; border-radius: 20px; display: flex; align-items: center; gap: 6px; font-size: 13px; text-decoration: none;
    background: var(--pill-bg); color: var(--pill-text); text-shadow: none; box-shadow: var(--pill-glow); font-weight: var(--weight-regular);
  }
  @container phone (min-width: 700px) { .card { left: 50%; right: auto; width: 420px; translate: -50% 0; } }
}
</style>
