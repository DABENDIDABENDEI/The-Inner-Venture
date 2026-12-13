<script setup lang="ts">
import OverlayLayer from './OverlayLayer.vue'
// 底部抽屜。用 position: fixed，電腦版會被 PhoneFrame 限制在手機框內。
import { useI18n } from '@/core/i18n'
import { useEscape } from '../composables/useEscape'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ title?: string }>()
const { t } = useI18n()
useEscape(open)
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="scrim" @click.self="open = false">
      <section data-part="sheet" class="sheet" role="dialog" aria-modal="true" :aria-label="title">
        <span class="grip" data-sheet-handle aria-hidden="true" />
        <header v-if="title" class="head" data-sheet-handle>
          <h2 class="title">{{ title }}</h2>
          <button type="button" class="close" @click="open = false">{{ t('common.close') }}</button>
        </header>
        <div class="body"><slot /></div>
        <footer v-if="$slots.actions"><slot name="actions" /></footer>
      </section>
    </div>
  </OverlayLayer>
</template>

<style scoped>
@layer components {
  .scrim { position: fixed; inset: 0; z-index: 50; background: var(--scrim); display: flex; align-items: flex-end; }
  .sheet {
    width: 100%; max-height: min(86%, calc(100% - var(--safe-top))); display: flex; flex-direction: column;
    padding: 8px 20px calc(20px + var(--safe-bottom)); border-radius: 28px 28px 0 0;
    border: 1px solid var(--glass-border); border-bottom: 0; background: var(--glass-solid);
    box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .grip { flex: none; padding: 6px; width: 52px; height: 16px; background-clip: content-box; margin: 0 auto 4px; border-radius: 2px; background-color: var(--hairline); }
  footer { flex: none; padding-top: 8px; }
  .head { flex: none; display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .close { flex: none; min-width: 44px; min-height: 44px; padding: 0 4px; font-size: 13px; opacity: 0.85; }
  .body { overscroll-behavior: contain; overflow-y: auto; min-height: 0; }
}
</style>
