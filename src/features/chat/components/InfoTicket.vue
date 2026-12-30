<script setup lang="ts">
// 最上面那張票根：頭像、名字、一句說明，撕線下面放「我的身份」。
import { useI18n } from '@/core/i18n'
import type { Me } from '@/core/identity'
import ChatFace, { type Face } from './ChatFace.vue'
import InfoRow from './InfoRow.vue'

defineProps<{ caption: string; face: Face; faceLabel: string; name: string; me?: Me }>()
defineEmits<{ edit: []; identity: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="ticket">
    <div class="caption">
      <span>{{ caption }}</span>
      <button type="button" @click="$emit('edit')">{{ t('chat.settings.editProfile') }}</button>
    </div>
    <div class="who">
      <button type="button" class="face" :aria-label="faceLabel" @click="$emit('edit')"><ChatFace :face="face" :size="70" /></button>
      <div class="person">
        <button type="button" class="name" data-open="nickname" @click="$emit('edit')">{{ name }}</button>
        <slot />
      </div>
    </div>
    <slot name="under" />
    <template v-if="me">
      <div class="tear" aria-hidden="true"></div>
      <InfoRow icon="user" data-role="me" :label="t('chat.settings.identity')" :value="me.name" @click="$emit('identity')" />
    </template>
  </div>
</template>

<style scoped>
@layer features {
  .ticket { padding: 4px 16px 0; background: var(--info-card, var(--panel-bg)); border: 1px solid var(--hairline); border-radius: 19px; }
  .caption, .who { display: flex; align-items: center; }
  .caption { justify-content: space-between; color: var(--text-soft); font-size: 12px; letter-spacing: 1.4px; }
  .caption button { min-width: 44px; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--accent); text-align: end; }
  .who { gap: 16px; padding-bottom: 12px; }
  .face { flex: none; border: 3px solid transparent; border-radius: 50%; outline: 1px solid color-mix(in srgb, var(--accent) 50%, transparent); }
  .person { flex: 1; min-width: 0; }
  .name, .person :slotted(.signature) { width: 100%; min-height: 44px; text-align: start; overflow-wrap: anywhere; }
  .name { display: block; font: 700 23px/1.3 'Noto Serif TC', 'PMingLiU', serif; }
  .person :slotted(.signature) { display: flex; gap: 6px; align-items: flex-start; padding-top: 6px; color: var(--text-soft); font-size: 14px; line-height: 1.45; }
  .person :slotted(.signature) :deep(svg) { flex: none; color: var(--accent); margin-top: 3px; }
  .tear { position: relative; margin-inline: -16px; height: 1px; background: repeating-linear-gradient(to right, color-mix(in srgb, var(--text-soft) 36%, transparent) 0 3px, transparent 3px 6px) center / calc(100% - 32px) 1px no-repeat; }
  .tear::before, .tear::after { content: ''; position: absolute; top: -11px; width: 10px; height: 20px; background: var(--pack-paper, var(--frost-bg)); border: 1px solid var(--hairline); }
  .tear::before { left: 0; border-radius: 0 12px 12px 0; border-left: none; }
  .tear::after { right: 0; border-radius: 12px 0 0 12px; border-right: none; }
}
</style>
