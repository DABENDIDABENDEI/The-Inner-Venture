<script setup lang="ts">
// 數字密碼鍵盤；打錯會晃一下。電腦也可以直接按數字鍵。底色用 --pad-rgb，沒給就用文字的顏色。
import { onMounted, onUnmounted, watch } from 'vue'
import { platform } from '@/core/platform'
import { useI18n } from '@/core/i18n'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{ code: string; length?: number; title: string; wrong?: boolean; disabled?: boolean }>(), { length: 4 })
const emit = defineEmits<{ press: [key: string] }>()
const { t } = useI18n()
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']
function type(e: KeyboardEvent): void {
  if (props.disabled || e.ctrlKey || e.metaKey || (e.target as Element | null)?.closest?.('input, textarea')) return
  if (/^\d$/.test(e.key)) emit('press', e.key)
  else if (e.key === 'Backspace') emit('press', 'del')
}
onMounted(() => window.addEventListener('keydown', type))
onUnmounted(() => window.removeEventListener('keydown', type))
watch(() => props.wrong, (on) => { if (on) platform.vibrate(60) })
</script>

<template>
  <div class="pad" data-part="passpad">
    <p class="msg" aria-live="polite">{{ title }}</p>
    <div class="dots" :data-state="wrong ? 'wrong' : undefined" role="status" :aria-label="t('common.pass.typed', { n: code.length })">
      <i v-for="i in length" :key="i" :data-on="i <= code.length || undefined" />
    </div>
    <slot />
    <div class="keys">
      <template v-for="k in KEYS" :key="k">
        <span v-if="!k" />
        <button v-else-if="k === 'del'" type="button" class="key ghost" :disabled="disabled" :aria-label="t('common.pass.del')" @click="emit('press', k)"><Icon name="backspace" :size="24" /></button>
        <button v-else type="button" class="key" :disabled="disabled" @click="emit('press', k)">{{ k }}</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .pad { --key: clamp(38px, min(20cqw, 10.4cqh), 78px); display: flex; flex-direction: column; align-items: center; gap: clamp(8px, 1.8cqh, 16px); }
  .msg { margin: 0; font-size: 17px; letter-spacing: 1px; text-align: center; }
  .dots { display: flex; gap: 20px; padding: 4px 0; }
  .dots i { width: 13px; height: 13px; border-radius: 50%; border: 1.5px solid currentColor; transition: background-color 0.12s ease, transform 0.12s ease; }
  .dots i[data-on] { background: currentColor; transform: scale(1.12); }
  .dots[data-state='wrong'] { animation: shake 0.42s; }
  .keys { display: grid; grid-template-columns: repeat(3, var(--key)); gap: calc(var(--key) * 0.2) calc(var(--key) * 0.32); }
  .key { width: var(--key); height: var(--key); border-radius: 50%; display: grid; place-items: center; font-size: calc(var(--key) * 0.42); font-weight: var(--weight-light); color: inherit; background: rgb(var(--pad-rgb, var(--ink-rgb)) / 0.18); transition: background-color 0.15s ease; }
  .key.ghost { background: none; }
  .key:active { background: rgb(var(--pad-rgb, var(--ink-rgb)) / 0.46); transition-duration: 0s; }
  .key:disabled { opacity: 0.4; }
  @keyframes shake { 20% { transform: translateX(-12px); } 40% { transform: translateX(11px); } 60% { transform: translateX(-7px); } 80% { transform: translateX(4px); } }
}
</style>
