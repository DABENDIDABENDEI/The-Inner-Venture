<script setup lang="ts">
// 寫新短信：選一位角色。已經傳過的接著原本那段。
import { computed, shallowRef, watch } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { listPeople, type Person } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { EmptyState, PersonSheet } from '@/ui'
import type { SmsThread } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ threads: SmsThread[] }>()
const emit = defineEmits<{ pick: [id: string] }>()
const { t } = useI18n()
const cards = shallowRef<Person[]>([])
watch(open, async (on) => { if (on) cards.value = await listPeople().catch(() => []) })
const items = computed(() => cards.value.map((c) => {
  const thread = props.threads.find((x) => x.id === c.id)
  return { ...c, note: thread?.blockedAt ? t('sms.tabs.blocked') : thread?.last || c.note, talkedAt: Math.max(c.talkedAt ?? 0, thread?.at ?? 0) }
}))
</script>

<template>
  <PersonSheet v-model:open="open" :title="t('sms.pickPerson')" :items="items" @pick="emit('pick', $event)">
    <EmptyState v-if="!cards.length" :text="t('common.person.none')">
      <RouterLink v-if="isUsable('character')" :to="featureRoute('character', 'edit')">{{ t('common.person.write') }}</RouterLink>
    </EmptyState>
  </PersonSheet>
</template>
