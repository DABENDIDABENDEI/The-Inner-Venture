<script setup lang="ts">
// 一次選好幾位的抽屜：一格一位，點一下選起來，和角色卡的封面排法相同。上面的 slot 放其他要填的（例如群名）。
import { computed, ref, shallowRef, watch } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { listPeople, type Person } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { FEW, usePeople } from '../composables/usePeople'
import { showToast } from '../toast'
import BottomSheet from './BottomSheet.vue'
import EmptyState from './EmptyState.vue'
import GlassButton from './GlassButton.vue'
import PeopleBar from './PeopleBar.vue'
import PeopleShelf from './PeopleShelf.vue'

const open = defineModel<boolean>('open', { required: true })
/** start：打開時已經選著的；inside：已經在裡面、不能取消的；least、most：最少、最多幾位。 */
const props = withDefaults(defineProps<{ title: string; doneText?: (n: number) => string; start?: string[]; inside?: string[]; least?: number; most?: number; busy?: boolean }>(), {
  doneText: undefined, start: () => [], inside: () => [], least: 0, most: Infinity,
})
const emit = defineEmits<{ done: [ids: string[]] }>()
const { t } = useI18n()
const people = shallowRef<Person[]>([])
const find = usePeople(() => people.value)
const picked = ref<string[]>([])
const on = computed(() => new Set([...props.inside, ...picked.value]))
watch(open, async (yes) => {
  if (!yes) return
  picked.value = [...props.start]
  find.clear()
  people.value = await listPeople().catch(() => [])
}, { immediate: true })
function toggle(id: string): void {
  if (picked.value.includes(id)) picked.value = picked.value.filter((x) => x !== id)
  else if (on.value.size >= props.most) showToast(t('common.find.full', { n: props.most }), 'error')
  else picked.value.push(id)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <EmptyState v-if="!people.length" :text="t('common.person.none')">
      <RouterLink v-if="isUsable('character')" :to="featureRoute('character', 'edit')">{{ t('common.person.write') }}</RouterLink>
    </EmptyState>
    <template v-else>
      <slot />
      <PeopleBar v-if="people.length > FEW" :find="find" class="bar" />
      <EmptyState v-if="!find.shown.length" :text="t('common.find.none')" />
      <PeopleShelf class="shelf" role="group" :aria-label="title" :people="find.shown" look="cover" picking :picked="picked" :locked="inside" @pick="toggle" />
    </template>
    <template v-if="people.length" #actions>
      <p v-if="picked.length < least" class="need">{{ t('common.find.least', { n: least }) }}</p>
      <GlassButton block data-act="done" :disabled="busy || picked.length < least" @click="emit('done', [...picked])">{{ doneText?.(picked.length) ?? t('common.find.done', { n: picked.length }) }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .bar { margin: 14px 0 0; }
  .shelf { padding: 14px 0; }
  .need { margin-bottom: 8px; text-align: center; font-size: 12.5px; color: var(--text-soft); }
}
</style>
