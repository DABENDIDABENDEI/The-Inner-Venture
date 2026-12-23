<script setup lang="ts">
import OverlayLayer from './OverlayLayer.vue'
import { useI18n } from '@/core/i18n'
import { useEscape } from '../composables/useEscape'
import GlassButton from './GlassButton.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ title: string; message?: string; confirmText?: string; cancelText?: string; danger?: boolean; extraText?: string }>()
const emit = defineEmits<{ confirm: []; extra: [] }>()
const { t } = useI18n()
useEscape(open)

// extraText：需要第三個選擇時（例如「不保存」），按鈕改成直排。
function extra(): void {
  emit('extra')
  open.value = false
}
function confirm(): void {
  emit('confirm')
  open.value = false
}
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="scrim" @click.self="open = false">
      <section data-part="dialog" class="dialog" role="alertdialog" aria-modal="true" :aria-label="title">
        <h2 class="title">{{ title }}</h2>
        <div class="message">
          <p v-if="message" class="msg">{{ message }}</p>
          <slot />
        </div>
        <div class="actions" :class="{ stack: extraText }">
          <GlassButton variant="ghost" block @click="open = false">{{ cancelText ?? t('common.cancel') }}</GlassButton>
          <GlassButton v-if="extraText" variant="ghost" block @click="extra">{{ extraText }}</GlassButton>
          <GlassButton :data-role="danger ? 'danger' : undefined" block @click="confirm">{{ confirmText ?? t('common.confirm') }}</GlassButton>
        </div>
      </section>
    </div>
  </OverlayLayer>
</template>

<style scoped>
@layer components {
  .scrim { position: fixed; inset: 0; z-index: 60; background: var(--scrim); display: flex; align-items: center; justify-content: center; padding: max(12px, var(--safe-top)) 24px max(12px, var(--safe-bottom)); }
  .dialog {
    max-height: 100%; width: 100%; max-width: 320px; padding: 22px 20px 18px; border-radius: var(--radius-panel);
    border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    display: flex; flex-direction: column; gap: 10px; text-align: center;
  }
  .message { min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
  .message:empty { display: none; }
  .title { max-height: 25%; overflow-y: auto; font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .msg { font-size: 13px; line-height: 1.6; opacity: 0.85; }
  .actions { flex: none; display: flex; gap: 10px; margin-top: 8px; }
  .actions.stack { flex-direction: column-reverse; }
}
</style>
