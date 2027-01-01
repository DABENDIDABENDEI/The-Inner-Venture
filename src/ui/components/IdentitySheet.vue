<script setup lang="ts">
// 換身分：你在這裡是誰。只負責選，影響多大由使用的畫面決定（一段對話，或現在的我）。
import { shallowRef, watch } from 'vue'
import { featureRoute } from '@/core/feature'
import { listMe, listMyselves, type Me, type Person } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import PersonSheet from './PersonSheet.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ current?: string; hint?: string }>()
const emit = defineEmits<{ pick: [me: Me] }>()
const { t } = useI18n()
const items = shallowRef<Person[]>([])
watch(open, async (on) => { if (on) items.value = await listMyselves().catch(() => []) }, { immediate: true })
async function pick(id: string): Promise<void> {
  const me = (await listMe()).items.find((p) => p.id === id)
  if (me && id !== props.current) emit('pick', me)
}
</script>

<template>
  <PersonSheet v-model:open="open" :title="t('common.person.me')" :hint="hint" :items="items" :current="current" @pick="pick">
    <slot />
    <RouterLink class="manage" :to="featureRoute('persona')">{{ t('common.person.manage') }}</RouterLink>
  </PersonSheet>
</template>

<style scoped>
@layer components {
  .manage { display: block; padding: 10px 0 14px; text-align: center; font-size: 13px; color: inherit; opacity: 0.85; }
}
</style>
