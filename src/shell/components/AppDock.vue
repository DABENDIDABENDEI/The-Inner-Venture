<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import type { ResolvedItem } from '../composables/useHomeItems'

defineProps<{ items: ResolvedItem[] }>()
const { t } = useI18n()
</script>

<template>
  <nav data-part="dock" class="dock" :aria-label="t('shell.home.dock')">
    <template v-for="item in items" :key="item.key">
      <RouterLink v-if="item.kind === 'app'" :to="item.to" data-part="dock-item" class="item">
        <Icon :name="item.icon as IconName" />
        <span>{{ t(item.label) }}</span>
      </RouterLink>
    </template>
  </nav>
</template>

<style scoped>
@layer components {
  .dock {
    height: 72px; padding: 0 12px; display: flex; align-items: center; justify-content: space-around;
    border: 1px solid var(--glass-border); border-radius: var(--radius-dock); background: var(--glass-bg); box-shadow: var(--glass-shadow);
    backdrop-filter: blur(24px) saturate(160%); -webkit-backdrop-filter: blur(24px) saturate(160%);
  }
  .item { width: 64px; height: 58px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: inherit; text-decoration: none; font-size: 11px; font-weight: var(--weight-regular); line-height: 1.4; }
}
</style>
