<script setup lang="ts">
// 資料夾右上角的自己：點了換用哪個身分收發短信。
import { useI18n } from '@/core/i18n'
import type { Me } from '@/core/identity'
import { AvatarBlob } from '@/ui'

defineProps<{ me?: Me; muted?: boolean }>()
const { t } = useI18n()
</script>

<template>
  <button type="button" class="ring" data-role="me" :aria-label="t('common.person.now', { name: me?.name ?? '' })">
    <AvatarBlob :seed="me?.seed ?? 4" :asset-id="me?.avatarId" :size="58" shape="round" :muted="muted" />
  </button>
</template>

<style scoped>
@layer features {
  .ring { width: 68px; height: 68px; display: grid; place-items: center; border-radius: 50%; background: rgb(var(--ink-rgb) / 0.06); box-shadow: inset 0 0 0 1px rgb(var(--ink-rgb) / 0.08); transition: transform 0.18s; }
  .ring:active { transform: scale(0.95); }
  @media (prefers-reduced-motion: reduce) { .ring { transition: none; } }
}
</style>
