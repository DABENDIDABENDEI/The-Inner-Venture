<script setup lang="ts">
// 底部抽屜。用 position: fixed，電腦版會被 PhoneFrame 限制在手機框內。
import { useI18n } from '@/core/i18n'
import { useEscape } from '../composables/useEscape'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ title?: string }>()
const { t } = useI18n()
useEscape(open)
</script>

<template>
  <Transition name="sheet">
    <div v-if="open" class="scrim" @click.self="open = false">
      <section data-part="sheet" class="sheet" role="dialog" aria-modal="true" :aria-label="title">
        <span class="grip" aria-hidden="true" />
        <header v-if="title" class="head">
          <h2 class="title">{{ title }}</h2>
          <button type="button" class="close" @click="open = false">{{ t('common.close') }}</button>
        </header>
        <div class="body"><slot /></div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
@layer components {
  .scrim { position: fixed; inset: 0; z-index: 50; background: var(--scrim); display: flex; align-items: flex-end; }
  .sheet {
    width: 100%; max-height: 86%; display: flex; flex-direction: column;
    padding: 8px 20px calc(20px + var(--safe-bottom)); border-radius: 28px 28px 0 0;
    border: 1px solid var(--glass-border); border-bottom: 0; background: var(--glass-solid);
    box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .grip { width: 40px; height: 4px; margin: 0 auto 10px; border-radius: 2px; background: var(--hairline); }
  .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .title { font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .close { min-height: 44px; padding: 0 4px; font-size: 13px; opacity: 0.85; }
  .body { overflow-y: auto; min-height: 0; }
  .sheet-enter-active, .sheet-leave-active { transition: opacity 0.2s ease; }
  .sheet-enter-active .sheet, .sheet-leave-active .sheet { transition: transform 0.25s ease; }
  .sheet-enter-from, .sheet-leave-to { opacity: 0; }
  .sheet-enter-from .sheet, .sheet-leave-to .sheet { transform: translateY(40px); }
}
</style>
