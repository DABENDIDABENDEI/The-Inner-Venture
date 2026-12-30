<script setup lang="ts">
// 圖示角落的未讀數字。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { badgeOf } from '../composables/useInbox'

const props = defineProps<{ app: string }>()
const { t } = useI18n()
const n = computed(() => badgeOf(props.app))
</script>

<template>
  <span v-if="n" class="badge" data-part="badge" role="img" :aria-label="t('shell.unread', { n })">{{ n }}</span>
</template>

<style scoped>
@layer components {
  .badge {
    position: absolute; z-index: 1; inset: -6px -6px auto auto; min-width: 19px; height: 19px; padding: 0 5px; display: grid; place-items: center; border-radius: 10px;
    background: var(--badge-bg); color: var(--badge-text); box-shadow: var(--badge-glow, none); font-size: 11px; font-weight: 600; line-height: 1; letter-spacing: 0; text-shadow: none; pointer-events: none;
  }
}
</style>
