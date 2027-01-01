<script setup lang="ts">
// 浮在動態上面的兩個按鈕：右下角發動態（拇指按得到；往下看的時候先收起來，不擋字），上面「有新動態」——新的不會自己插進來把畫面往下推。
import { useI18n } from '@/core/i18n'
import { FloatButton, Icon } from '@/ui'

defineProps<{ fresh: number }>()
const emit = defineEmits<{ compose: []; show: [] }>()
const { t } = useI18n()
</script>

<template>
  <button v-if="fresh" type="button" class="new" @click="emit('show')"><Icon name="up" :size="16" />{{ t('space.newPosts', { n: fresh }) }}</button>
  <FloatButton class="compose" icon="edit" shy :label="t('space.compose')" @click="emit('compose')" />
</template>

<style scoped>
@layer features {
  .compose { --float-right: max(18px, calc(50% - 372px)); --float-bottom: calc(22px + var(--safe-bottom)); }
  .new { position: absolute; z-index: 3; left: 50%; top: calc(var(--screen-top) + 88px); height: 40px; display: inline-flex; align-items: center; gap: 6px; padding: 0 18px; border-radius: var(--radius-pill); background: var(--pill-bg); color: var(--pill-text); font-size: 13.5px; text-shadow: none; box-shadow: var(--pill-glow), 0 4px 14px rgb(var(--shadow-rgb) / 0.35); transform: translateX(-50%); animation: drop 0.3s ease-out; }
  @keyframes drop { from { opacity: 0; transform: translate(-50%, -16px); } }
  @media (prefers-reduced-motion: reduce) { .new { animation: none; } }
}
</style>
