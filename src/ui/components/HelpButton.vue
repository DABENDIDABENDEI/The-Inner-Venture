<script setup lang="ts">
// 頂欄標題旁的「?」：點開一張小卡，用一句話說這個 App 是做什麼的，再列幾條怎麼用。
// helpKey 指到語言檔裡的 { intro, tips }，tips 用換行分條。
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { useEscape } from '../composables/useEscape'
import OverlayLayer from './OverlayLayer.vue'
import GlassButton from './GlassButton.vue'
import Icon from './Icon.vue'

const props = defineProps<{ helpKey: string; title: string }>()
const { t } = useI18n()
const router = useRouter()
const open = ref(false)
useEscape(open)
/** 到「幫助」接著問這一頁的事。 */
function ask(): void {
  open.value = false
  void router.push({ name: 'help', query: { from: props.helpKey } })
}
const tips = computed(() => t(`${props.helpKey}.tips`).split('\n').filter(Boolean))
</script>

<template>
  <button type="button" class="q" data-part="help-button" :aria-label="t('common.help', { name: title })" @click="open = true">
    <Icon name="question" :size="13" />
  </button>
  <OverlayLayer v-if="open">
    <div class="scrim" @click.self="open = false">
      <section data-part="dialog" class="card" role="dialog" aria-modal="true" :aria-label="t('common.help', { name: title })">
        <h2 class="title">{{ title }}</h2>
        <p class="intro">{{ t(`${helpKey}.intro`) }}</p>
        <ol class="tips">
          <li v-for="(tip, i) in tips" :key="i">{{ tip }}</li>
        </ol>
        <GlassButton block variant="ghost" size="sm" @click="ask">{{ t('common.askMore') }}</GlassButton>
        <GlassButton block size="sm" @click="open = false">{{ t('common.gotIt') }}</GlassButton>
      </section>
    </div>
  </OverlayLayer>
</template>

<style scoped>
@layer components {
  .q {
    flex: none; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
    border: 1px solid var(--ghost-border); background: var(--ghost-bg); font-size: 12px; line-height: 1; letter-spacing: 0; opacity: 0.85;
    position: relative;
  }
  /* 圖示小，但點擊範圍保持 36px 以上。 */
  .q::after { content: ''; position: absolute; inset: -13px -9px; }
  .scrim { position: fixed; inset: 0; z-index: 60; background: var(--scrim); display: flex; align-items: center; justify-content: center; padding: max(12px, var(--safe-top)) 24px max(12px, var(--safe-bottom)); }
  .card {
    max-height: 100%; overflow-y: auto; width: 100%; max-width: 320px; padding: 18px 18px 14px; border-radius: var(--radius-card);
    border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur); display: flex; flex-direction: column; gap: 8px;
  }
  .title { font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; text-align: center; }
  .intro { font-size: 13px; line-height: 1.6; }
  .tips { margin: 0 0 6px; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; line-height: 1.55; opacity: 0.88; list-style: decimal; }
}
</style>
