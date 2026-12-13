<script setup lang="ts">
import { useI18n } from '@/core/i18n'
import { Icon, ToggleSwitch, type IconName } from '@/ui'
import { useFeatureToggles } from '../composables/useFeatureToggles'

const props = defineProps<{ id: string; name: string; icon: string; hint: string; links: { id: string; label: string }[] }>()
const { t } = useI18n()
const { featureModel, linkModel } = useFeatureToggles()
const on = featureModel(props.id)
const linkModels = Object.fromEntries(props.links.map((l) => [l.id, linkModel(props.id, l.id)]))
</script>

<template>
  <div class="row" data-part="list-row" :data-feature="id" :data-state="on ? 'on' : 'off'">
    <div class="main">
      <span class="tile"><Icon :name="icon as IconName" :size="20" /></span>
      <span class="text"><span class="title">{{ name }}</span><span v-if="hint" class="hint">{{ hint }}</span></span>
      <ToggleSwitch v-model="on" :label="name" />
    </div>
    <div v-for="link in links" :key="link.id" class="link">
      <span class="link-label">{{ t('shell.features.link') }} · {{ link.label }}</span>
      <ToggleSwitch v-model="linkModels[link.id].value" :label="link.label" :disabled="!on" />
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .row { padding: 10px 16px; }
  .row + .row { border-top: 1px solid var(--hairline); }
  .main { display: flex; align-items: center; gap: 12px; min-height: 48px; }
  .tile { width: 38px; height: 38px; flex: none; border-radius: 13px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--glass-border); background: var(--icon-bg); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .title { font-size: 14px; font-weight: var(--weight-regular); }
  .hint { font-size: 11px; opacity: 0.75; }
  .link { margin: 6px 0 2px 50px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12px; opacity: 0.9; }
  .row[data-state='off'] .tile, .row[data-state='off'] .text { opacity: 0.55; }
}
</style>
