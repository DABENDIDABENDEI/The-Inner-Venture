<script setup lang="ts">
// 選收件人：哪位角色，或未來的自己。
import { computed, shallowRef, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { listPeople, type CharacterSummary, type Person } from '@/core/identity'
import { hashOf } from '@/core/scenes'
import { PersonSheet } from '@/ui'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ cards: CharacterSummary[]; current: string }>()
const emit = defineEmits<{ pick: [id: string] }>()
const { t } = useI18n()
const cards = shallowRef<Person[]>(props.cards)
watch(open, async (on) => { if (on) cards.value = await listPeople().catch(() => props.cards) })
/** 未來的自己一直排第一個。 */
const items = computed<Person[]>(() => [{ id: 'me', name: t('letters.future'), seed: hashOf('me'), note: t('letters.futureNote'), talkedAt: Infinity }, ...cards.value])
</script>

<template>
  <PersonSheet v-model:open="open" :title="t('letters.write.to')" :items="items" :current="current" @pick="emit('pick', $event)" />
</template>
