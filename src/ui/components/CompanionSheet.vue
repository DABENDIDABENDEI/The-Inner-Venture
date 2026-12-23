<script setup lang="ts">
// 當場換一位角色。place 是功能 id：選了誰會記在那個地方，不影響別處。
import { shallowRef, watch } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { listCharacters, rememberCompanion, type CharacterSummary } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import EmptyState from './EmptyState.vue'
import PersonSheet from './PersonSheet.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ place: string; title: string; current?: string }>()
const emit = defineEmits<{ pick: [id: string] }>()
const { t } = useI18n()
const cards = shallowRef<CharacterSummary[]>([])
watch(open, async (on) => { if (on) cards.value = await listCharacters().catch(() => []) }, { immediate: true })
function pick(id: string): void {
  rememberCompanion(props.place, id)
  if (id !== props.current) emit('pick', id)
}
</script>

<template>
  <PersonSheet v-model:open="open" :title="title" :items="cards" :current="current" @pick="pick">
    <EmptyState v-if="!cards.length" :text="t('common.person.none')">
      <RouterLink v-if="isUsable('character')" :to="featureRoute('character', 'edit')">{{ t('common.person.write') }}</RouterLink>
    </EmptyState>
  </PersonSheet>
</template>
