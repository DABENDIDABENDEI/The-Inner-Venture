<script setup lang="ts">
// 四位數密碼鍵盤；打錯會輕輕晃一下。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { CODE_LENGTH } from '../logic/passcode'

defineProps<{ code: string; wrong: boolean }>()
const emit = defineEmits<{ press: [key: string] }>()
const { t } = useI18n()
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']
</script>

<template>
  <div class="pad" data-part="passpad">
    <div class="dots" :data-state="wrong ? 'wrong' : undefined" role="status" :aria-label="t('his-phone.typed', { n: code.length })">
      <i v-for="i in CODE_LENGTH" :key="i" :data-on="i <= code.length || undefined" />
    </div>
    <p class="msg">{{ wrong ? t('his-phone.wrong') : t('his-phone.enterCode') }}</p>
    <div class="keys">
      <template v-for="k in KEYS" :key="k">
        <span v-if="!k" />
        <button v-else-if="k === 'del'" type="button" class="key ghost" :aria-label="t('his-phone.del')" @click="emit('press', k)"><Icon name="back" :size="20" /></button>
        <button v-else type="button" class="key" @click="emit('press', k)">{{ k }}</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .pad { display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .dots { display: flex; gap: 16px; }
  .dots i { width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid currentColor; opacity: 0.85; }
  .dots i[data-on] { background: currentColor; }
  .dots[data-state='wrong'] { animation: shake 0.35s; }
  .msg { font-size: 11.5px; opacity: 0.8; letter-spacing: 1px; }
  .keys { display: grid; grid-template-columns: repeat(3, 64px); gap: 14px 22px; }
  @container phone (max-width: 359px) { .keys { column-gap: 12px; } }
  .key {
    width: 64px; height: 64px; border-radius: 50%; font-size: 24px; font-weight: var(--weight-thin); color: inherit;
    border: 1px solid rgb(var(--his-ink-rgb) / 0.35); background: rgb(var(--his-ink-rgb) / 0.12); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  }
  /* 電腦視窗矮的時候，手機跟著變矮，按鍵也小一點。 */
  @container phone (min-width: 700px) and (max-height: 700px) { .keys { gap: 8px 26px; } .key { height: 40px; border-radius: 20px; font-size: 20px; } }
  .key.ghost { border-color: transparent; background: none; }
  .key:active { background: rgb(var(--his-ink-rgb) / 0.3); }
  @keyframes shake { 25% { transform: translateX(-8px); } 50% { transform: translateX(8px); } 75% { transform: translateX(-4px); } }
}
</style>
