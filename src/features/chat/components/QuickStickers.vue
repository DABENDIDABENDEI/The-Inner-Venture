<script setup lang="ts">
// 和這位角色有關的其他地方，像貼紙一樣排一排，沒有框。關掉的功能不會出現。
import { computed } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'

const props = defineProps<{ chatId: string; characterId?: string }>()
const { t } = useI18n()
const links = computed(() => {
  const c = props.characterId
  const all: { id: string; icon: IconName; to: object; on: boolean }[] = [
    { id: 'character', icon: 'card-write', to: featureRoute('character', 'edit', { id: c ?? '' }), on: !!c },
    { id: 'his-phone', icon: 'phone', to: featureRoute('his-phone', 'home', { with: c ?? '' }), on: !!c },
    { id: 'space', icon: 'star', to: featureRoute('space', 'person', { c: c ?? '' }), on: !!c },
    { id: 'prompts', icon: 'eye', to: featureRoute('prompts', 'preview', { chat: props.chatId }), on: true },
  ]
  return all.filter((l) => l.on && isUsable(l.id))
})
</script>

<template>
  <nav v-if="links.length" :aria-label="t('chat.settings.quick.label')">
    <RouterLink v-for="l in links" :key="l.id" :to="l.to" :data-quick="l.id"><Icon :name="l.icon" :size="28" />{{ t(`chat.settings.quick.${l.id}`) }}</RouterLink>
  </nav>
</template>

<style scoped>
@layer features {
  nav { display: flex; justify-content: space-around; }
  a { --dot: var(--paper-rose-rgb); position: relative; min-width: 64px; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 6px 0 2px; color: inherit; font-size: 12px; text-decoration: none; }
  /* 線條圖示後面偏一點的色塊，像印刷沒對準。 */
  a::before { content: ''; position: absolute; top: 12px; left: calc(50% - 8px); width: 27px; height: 25px; border-radius: 48% 52% 55% 45% / 55% 46% 54% 45%; background: rgb(var(--dot) / 0.6); }
  a > * { position: relative; }
  a:nth-child(2) { --dot: var(--paper-mint-rgb); }
  a:nth-child(3) { --dot: var(--paper-lemon-rgb); }
  a:nth-child(4) { --dot: var(--paper-lilac-rgb); }
  a:active { transform: scale(0.94); }
  @media (hover: hover) { a:hover { text-decoration: underline; } }
}
</style>
