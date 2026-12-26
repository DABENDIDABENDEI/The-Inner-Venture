<script setup lang="ts">
// 聊天設定最上面的捷徑：和這位角色有關的其他地方。關掉的功能不會出現。
import { computed } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { GlassCard, Icon, type IconName } from '@/ui'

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
    <RouterLink v-for="l in links" :key="l.id" :to="l.to" :data-quick="l.id">
      <GlassCard as="span" radius="card" pad="12px 4px 10px" class="tile">
        <span class="ic" aria-hidden="true"><Icon :name="l.icon" :size="20" /></span>
        <span class="name">{{ t(`chat.settings.quick.${l.id}`) }}</span>
      </GlassCard>
    </RouterLink>
  </nav>
</template>

<style scoped>
@layer features {
  nav { width: 100%; display: flex; justify-content: center; gap: 8px; }
  a { flex: 1 1 0; min-width: 0; max-width: 150px; color: inherit; text-decoration: none; }
  a:active { opacity: 0.78; }
  .tile { display: flex; flex-direction: column; align-items: center; gap: 7px; }
  .ic { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 12px; background: var(--accent-soft); }
  .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; }
}
</style>
