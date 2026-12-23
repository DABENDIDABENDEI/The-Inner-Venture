<script setup lang="ts">
// 一排手機的主人，點誰就拿起誰的。
import { useI18n } from '@/core/i18n'
import type { CharacterSummary } from '@/core/identity'
import { AvatarBlob } from '@/ui'

defineProps<{ phones: CharacterSummary[]; owner?: string }>()
const emit = defineEmits<{ take: [id: string] }>()
const { t } = useI18n()
</script>

<template>
  <div class="shelf" role="radiogroup" :aria-label="t('his-phone.whose')">
    <button v-for="p in phones" :key="p.id" type="button" role="radio" class="one" :aria-checked="p.id === owner" :data-person="p.id" @click="emit('take', p.id)">
      <AvatarBlob :seed="p.seed" :asset-id="p.avatarId" :size="44" shape="round" /><span class="name">{{ p.name }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer features {
  .shelf { width: fit-content; max-width: 100%; margin: 0 auto 12px; display: flex; gap: 6px; padding: 4px; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
  .shelf::-webkit-scrollbar { display: none; }
  .one { flex: none; width: 64px; display: flex; flex-direction: column; align-items: center; gap: 5px; opacity: 0.6; }
  .one[aria-checked='true'], .one:hover { opacity: 1; }
  .one[aria-checked='true'] :deep([data-part='avatar']) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .name { max-width: 100%; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
