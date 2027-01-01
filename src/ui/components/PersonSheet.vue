<script setup lang="ts">
// 選一個人的抽屜：樣子和角色卡、我的身分那一頁相同，目前的那位打勾。人多的時候上面有搜尋和標籤，也能換成封面排法，最近聊天的在前。
// 換角色、換身分、寫信給誰、短信收件人都用它；top 放那個功能自己要選的東西。
import { computed, ref, watch } from 'vue'
import type { Person } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { FEW, usePeople } from '../composables/usePeople'
import BottomSheet from './BottomSheet.vue'
import EmptyState from './EmptyState.vue'
import GlassButton from './GlassButton.vue'
import Icon from './Icon.vue'
import PeopleBar from './PeopleBar.vue'
import PeopleShelf, { type ShelfLook } from './PeopleShelf.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ title: string; hint?: string; items: Person[]; current?: string }>()
const emit = defineEmits<{ pick: [id: string] }>()
const { t } = useI18n()
const find = usePeople(() => props.items)
const many = computed(() => props.items.length > FEW)
const chosen = ref<ShelfLook>('row')
const look = computed(() => (many.value ? chosen.value : 'row'))
watch(open, (on) => {
  if (!on) return
  find.clear()
  chosen.value = readSetting<ShelfLook>('people.pickLook', 'row')
}, { immediate: true })
function turn(): void { writeSetting('people.pickLook', chosen.value = chosen.value === 'cover' ? 'row' : 'cover') }
function pick(id: string): void {
  open.value = false
  emit('pick', id)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <p v-if="hint" class="hint">{{ hint }}</p>
    <slot name="top" />
    <PeopleBar v-if="many" :find="find">
      <GlassButton variant="round" :aria-label="t('common.find.look')" data-act="look" :data-look="look" @click="turn"><Icon :name="look === 'cover' ? 'list' : 'grid'" :size="18" /></GlassButton>
    </PeopleBar>
    <EmptyState v-if="items.length && !find.shown.length" :text="t('common.find.none')" />
    <PeopleShelf class="shelf" role="radiogroup" :aria-label="title" :people="find.shown" :look="look" single :current="current" @pick="pick" />
    <slot />
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .hint { margin: -4px 0 14px; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .shelf { padding-bottom: 14px; }
}
</style>
