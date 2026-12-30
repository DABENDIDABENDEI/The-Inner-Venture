<script setup lang="ts">
// 只顯示已啟用的角色捷徑。
import { computed } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'

const props = defineProps<{ pinned: boolean; characterId?: string }>()
defineEmits<{ pin: [] }>()
const { t } = useI18n()
const links = computed(() => {
  const c = props.characterId
  const all: { id: string; icon: IconName; to: object; on: boolean }[] = [
    { id: 'character', icon: 'card-write', to: featureRoute('character', 'edit', { id: c ?? '' }), on: !!c },
    { id: 'his-phone', icon: 'phone', to: featureRoute('his-phone', 'phone', { with: c ?? '' }), on: !!c },
    { id: 'space', icon: 'star', to: featureRoute('space', 'person', { c: c ?? '' }), on: !!c },
  ]
  return all.filter((l) => l.on && isUsable(l.id))
})
</script>

<template>
  <nav :aria-label="t('chat.settings.quick.label')">
    <RouterLink v-for="l in links" :key="l.id" :to="l.to" :data-quick="l.id"><Icon :name="l.icon" :size="21" />{{ t(`chat.settings.quick.${l.id}`) }}</RouterLink>
    <button type="button" data-set="pin" :aria-pressed="pinned" @click="$emit('pin')"><Icon name="pin" :size="21" />{{ t(pinned ? 'chat.settings.pinned' : 'chat.settings.pin') }}</button>
  </nav>
</template>

<style scoped>
@layer features {
  nav { display: flex; gap: 8px; margin: 10px 0 2px; }
  a, button { flex: 1; min-height: 68px; border: 1px solid var(--hairline); border-radius: 14px; background: var(--info-card, var(--panel-bg)); display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 7px; font-size: 14px; color: inherit; text-decoration: none; }
  button[aria-pressed=true] { color: var(--accent); }
  button[aria-pressed=true] svg { fill: currentColor; }
  @container phone (max-width: 359px) { a, button { font-size: 14px; } }
}
</style>
