<script setup lang="ts">
// 寫新短信：上面是用哪個身分發，下面選一位角色。已經傳過的接著原本那段。
import { computed, shallowRef, watch } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { listPeople, type Me, type Person } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, EmptyState, Icon, PersonSheet } from '@/ui'
import type { SmsThread } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ threads: SmsThread[]; me?: Me }>()
const emit = defineEmits<{ pick: [id: string]; me: [] }>()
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
    <template v-if="me" #top>
      <button type="button" class="from" data-act="from" :aria-label="t('common.person.now', { name: me.name })" @click="emit('me')">
        <span class="label">{{ t('sms.me.from') }}</span>
        <AvatarBlob :seed="me.seed" :asset-id="me.avatarId" :size="34" shape="round" /><span class="name">{{ me.name }}</span><Icon name="swap" :size="18" />
      </button>
    </template>
    <EmptyState v-if="!cards.length" :text="t('common.person.none')">
      <RouterLink v-if="isUsable('character')" :to="featureRoute('character', 'edit')">{{ t('common.person.write') }}</RouterLink>
    </EmptyState>
  </PersonSheet>
</template>

<style scoped>
@layer features {
  .from { width: 100%; min-height: 54px; display: flex; align-items: center; gap: 10px; margin-bottom: 14px; padding: 0 16px; border: 1px dashed var(--ghost-border); border-radius: 27px; color: inherit; text-align: start; }
  .label { flex: none; margin-inline-end: 4px; font-size: 13px; color: var(--text-soft); }
  .name { flex: 1; min-width: 0; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
