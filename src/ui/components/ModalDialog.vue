<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import { useEscape } from '../composables/useEscape'
import GlassButton from './GlassButton.vue'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ title: string; message?: string; confirmText?: string; cancelText?: string; danger?: boolean }>()
const emit = defineEmits<{ confirm: [] }>()
const { t } = useI18n()
useEscape(open)

function confirm(): void {
  emit('confirm')
  open.value = false
}
</script>

<template>
  <Transition name="fade">
    <div v-if="open" class="scrim" @click.self="open = false">
      <section data-part="dialog" class="dialog" role="alertdialog" aria-modal="true" :aria-label="title">
        <h2 class="title">{{ title }}</h2>
        <p v-if="message" class="msg">{{ message }}</p>
        <slot />
        <div class="actions">
          <GlassButton variant="ghost" block @click="open = false">{{ cancelText ?? t('common.cancel') }}</GlassButton>
          <GlassButton :data-role="danger ? 'danger' : undefined" block @click="confirm">{{ confirmText ?? t('common.confirm') }}</GlassButton>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
@layer components {
  .scrim { position: fixed; inset: 0; z-index: 60; background: var(--scrim); display: flex; align-items: center; justify-content: center; padding: 24px; }
  .dialog {
    width: 100%; max-width: 320px; padding: 22px 20px 18px; border-radius: var(--radius-panel);
    border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    display: flex; flex-direction: column; gap: 10px; text-align: center;
  }
  .title { font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .msg { font-size: 13px; line-height: 1.6; opacity: 0.85; }
  .actions { display: flex; gap: 10px; margin-top: 8px; }
  .fade-enter-active, .fade-leave-active { transition: opacity 0.18s ease; }
  .fade-enter-from, .fade-leave-to { opacity: 0; }
}
</style>
