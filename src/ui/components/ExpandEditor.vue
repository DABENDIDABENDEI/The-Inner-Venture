<script setup lang="ts">
// 長文字的展開編輯：一顆小按鈕，點了用幾乎整個畫面單獨寫這一欄。
// 打的字直接回到原本的欄位，所以怎麼關掉都不會不見；lazy 時等關掉才一次交回去（例如會立刻套用的 CSS）。
import { nextTick, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { useEscape } from '../composables/useEscape'
import GlassButton from './GlassButton.vue'
import Icon from './Icon.vue'
import OverlayLayer from './OverlayLayer.vue'

const model = defineModel<string>({ default: '' })
const props = defineProps<{ title?: string; placeholder?: string; code?: boolean; lazy?: boolean }>()
const { t } = useI18n()
const open = ref(false)
const text = ref('')
const field = ref<HTMLTextAreaElement>()
useEscape(open)

function start(): void {
  text.value = model.value
  open.value = true
}
watch(text, (v) => { if (open.value && !props.lazy) model.value = v })
watch(open, (v) => { if (!v && model.value !== text.value) model.value = text.value })
// 等浮層自己拿完焦點，再把游標放到最後面。
watch(field, (el) => void nextTick(() => {
  el?.focus({ preventScroll: true })
  el?.setSelectionRange(el.value.length, el.value.length)
}), { flush: 'post' })
</script>

<template>
  <button type="button" class="expand" data-part="expand-button" :aria-label="t('common.expand')" :title="t('common.expand')" @click="start">
    <Icon name="resize" :size="15" />
  </button>
  <OverlayLayer v-if="open">
    <div class="scrim" @click.self="open = false">
      <section class="panel" data-part="expand-editor" role="dialog" aria-modal="true" :aria-label="title || t('common.expand')">
        <header>
          <h2>{{ title }}</h2>
          <GlassButton size="sm" @click="open = false">{{ t('common.done') }}</GlassButton>
        </header>
        <textarea ref="field" v-model="text" :class="{ code }" :spellcheck="code ? 'false' : undefined" :placeholder="placeholder" :aria-label="title || t('common.expand')" />
      </section>
    </div>
  </OverlayLayer>
</template>

<style scoped>
@layer components {
  .expand { position: relative; flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; color: inherit; opacity: 0.75; }
  /* 圖示小，觸控範圍補到 44px；往左補，不往右凸出表單。 */
  .expand::after { content: ''; position: absolute; inset: -8px 0 -8px -16px; }
  @media (hover: hover) { .expand:hover { opacity: 1; background: var(--ghost-bg); } }
  .scrim {
    position: fixed; inset: 0; background: var(--scrim); display: flex; justify-content: center;
    padding: calc(var(--safe-top) + 12px) 12px calc(var(--safe-bottom) + 12px);
  }
  .panel {
    width: 100%; max-width: 860px; min-height: 0; display: flex; flex-direction: column; gap: 12px; padding: 14px 20px 20px;
    border: 1px solid var(--glass-border); border-radius: var(--radius-panel); background: var(--glass-solid); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  header { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  h2 { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  textarea {
    flex: 1; min-height: 0; width: 100%; padding: 16px 18px; resize: none; outline: none; border: 1px solid var(--glass-border); border-radius: 18px;
    background: var(--ghost-bg); font-size: 15px; line-height: 1.8; text-shadow: none; overscroll-behavior: contain;
  }
  .code { background: var(--code-bg); color: var(--code-text); font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 13px; line-height: 1.6; }
  @container phone (min-width: 760px) and (min-height: 481px) { .scrim { padding: 24px; } }
}
</style>
