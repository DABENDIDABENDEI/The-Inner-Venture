<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute, getFeature, isEnabled } from '@/core/feature'

const { t } = useI18n()
const shortcuts = computed(() => (['prompts', 'worldbook'] as const)
  .filter(id => isEnabled(id))
  .map(id => ({ id, name: t(getFeature(id)?.name ?? id), to: featureRoute(id, 'home') })))
</script>

<template>
  <nav v-if="shortcuts.length" :aria-label="t('shell.settings.sections.ai')">
    <RouterLink v-for="s in shortcuts" :key="s.id" :to="s.to" :class="s.id">
      <span class="art" aria-hidden="true" />
      {{ s.name }}
      <svg class="icon" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 18 6M7 6h11v11" /></svg>
    </RouterLink>
  </nav>
</template>

<style scoped>
@layer components {
  nav { display: flex; gap: 12px; }
  a {
    flex: 1; display: flex; align-items: center; gap: 9px; padding: 14px; border-radius: 22px;
    background: linear-gradient(115deg, var(--wash), transparent 88%), var(--settings-surface);
    border: 1px solid var(--settings-border); box-shadow: var(--settings-shadow); color: var(--settings-text);
    font-size: 16px; font-weight: 600; text-decoration: none;
  }
  .prompts { --wash: var(--wash-prompts); --art: url('./art/prompts.svg'); }
  .worldbook { --wash: var(--wash-worldbook); --art: url('./art/worldbook.svg'); }
  .art { flex: none; width: clamp(34px, 13cqi, 66px); aspect-ratio: 1; background: var(--art) center / contain no-repeat; }
  svg { margin-left: auto; color: var(--settings-muted); flex: none; }
  @media (hover: hover) { a:hover { border-color: var(--settings-primary); } }
  @container (max-width: 380px) {
    nav { gap: 8px; }
    a { gap: 5px; padding: 12px 9px; font-size: 14px; }
  }
  @container (max-width: 305px) {
    .art { width: 30px; }
    a { padding-inline: 6px; gap: 3px; }
  }
}
</style>
