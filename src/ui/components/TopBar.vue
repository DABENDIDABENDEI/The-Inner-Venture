<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import GlassButton from './GlassButton.vue'
import Icon from './Icon.vue'
import HelpButton from './HelpButton.vue'

defineProps<{ title: string; backLabel?: string; helpKey?: string }>()
const emit = defineEmits<{ back: [] }>()
const { t } = useI18n()
</script>

<template>
  <header data-part="top-bar" class="bar">
    <GlassButton data-back variant="round" :aria-label="backLabel ?? t('common.back')" @click="emit('back')">
      <Icon name="back" />
    </GlassButton>
    <div class="mid">
      <h1 class="title">{{ title }}</h1>
      <HelpButton v-if="helpKey" :help-key="helpKey" :title="title" />
    </div>
    <div class="end">
      <slot name="end" />
    </div>
  </header>
</template>

<style scoped>
@layer components {
  .bar { height: 44px; flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  @container phone (min-width: 370px) {
    .bar:has(.end > .actions) { display: grid; grid-template-columns: 1fr minmax(0, auto) 1fr; }
  }
  .mid { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 6px; }
  .title { min-width: 0; text-align: center; font-size: 17px; font-weight: var(--weight-regular); letter-spacing: 3px; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .end :deep(a[data-part='button'][data-state='round']) {
    width: var(--tap-size); height: var(--tap-size); flex: none; border-radius: 50%;
    display: grid; place-items: center; color: inherit; text-decoration: none;
    border: 1px solid var(--glass-border); background: var(--round-btn-bg); box-shadow: 0 0 10px var(--hairline);
  }
  .end { min-width: var(--tap-size); display: flex; justify-content: flex-end; }
}
</style>
