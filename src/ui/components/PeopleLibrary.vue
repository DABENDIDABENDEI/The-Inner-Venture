<script setup lang="ts">
// 角色卡、我的身分共用的整頁：搜尋和標籤、封面或列表、排序、整理（一次替好幾位加標籤或收藏）。
// tools 放那一頁自己的按鈕；sub、end 是列表排法裡每一位多顯示的東西。
import { computed, ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { countTags, PEOPLE_SORTS, type Filing, type Person } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { usePeople } from '../composables/usePeople'
import BottomSheet from './BottomSheet.vue'
import ChoiceSheet from './ChoiceSheet.vue'
import EmptyState from './EmptyState.vue'
import GlassButton from './GlassButton.vue'
import Icon from './Icon.vue'
import PeopleBar from './PeopleBar.vue'
import PeopleShelf, { type ShelfLook } from './PeopleShelf.vue'
import TagField from './TagField.vue'

const props = withDefaults(defineProps<{ people: Person[]; page: string; startLook?: ShelfLook; to?: (p: Person) => RouteLocationRaw; current?: string }>(), { startLook: 'cover', to: undefined, current: undefined })
const emit = defineEmits<{ pick: [id: string]; file: [ids: string[], filing: Filing] }>()
const { t } = useI18n()
const find = usePeople(() => props.people, props.page)
const look = ref(readSetting<ShelfLook>(`${props.page}.look`, props.startLook))
function turn(): void { writeSetting(`${props.page}.look`, look.value = look.value === 'cover' ? 'row' : 'cover') }
const sorting = ref(false)
const sorts = computed(() => PEOPLE_SORTS.map((id) => ({ id, label: t(`common.find.sorts.${id}`) })))

const picking = ref(false)
const picked = ref<string[]>([])
const chosen = computed(() => props.people.filter((p) => picked.value.includes(p.id)))
const allIn = computed(() => find.shown.length > 0 && find.shown.every((p) => picked.value.includes(p.id)))
function arrange(): void { picking.value = !picking.value; picked.value = [] }
function onPick(id: string): void {
  if (!picking.value) emit('pick', id)
  else picked.value = picked.value.includes(id) ? picked.value.filter((x) => x !== id) : [...picked.value, id]
}
function pickAll(): void { picked.value = allIn.value ? [] : find.shown.map((p) => p.id) }
const allPinned = computed(() => chosen.value.every((p) => p.pinned))

const tagging = ref(false)
const tags = ref<string[]>([])
/** 選到的每一位都有的標籤。 */
const shared = computed(() => countTags(chosen.value).filter((x) => x.n === chosen.value.length).map((x) => x.tag))
const known = computed(() => countTags(props.people).map((x) => x.tag))
function openTags(): void { tags.value = [...shared.value]; tagging.value = true }
function saveTags(): void {
  emit('file', [...picked.value], { add: tags.value.filter((x) => !shared.value.includes(x)), drop: shared.value.filter((x) => !tags.value.includes(x)) })
  tagging.value = false
}
</script>

<template>
  <PeopleBar :find="find">
    <GlassButton variant="round" :aria-label="t('common.find.look')" data-act="look" :data-look="look" @click="turn"><Icon :name="look === 'cover' ? 'list' : 'grid'" :size="18" /></GlassButton>
  </PeopleBar>
  <div class="tools">
    <button type="button" class="sort" data-act="sort" @click="sorting = true"><Icon name="sort" :size="15" />{{ t(`common.find.sorts.${find.sort}`) }}</button>
    <span class="gap" />
    <template v-if="picking"><GlassButton variant="ghost" size="sm" @click="pickAll">{{ t(allIn ? 'common.find.pickNone' : 'common.find.pickAll') }}</GlassButton></template>
    <slot v-else name="tools" />
    <GlassButton v-if="people.length > 1" variant="ghost" size="sm" data-act="arrange" :aria-pressed="picking" @click="arrange">{{ t(picking ? 'common.done' : 'common.find.arrange') }}</GlassButton>
  </div>
  <EmptyState v-if="!find.shown.length" :text="t('common.find.none')" />
  <PeopleShelf :people="find.shown" :look="look" :to="to" :picking="picking" :picked="picked" :current="current" @pick="onPick">
    <template v-if="$slots.sub" #sub="{ person }"><slot name="sub" :person="person" /></template>
    <template v-if="$slots.end" #end="{ person }"><slot name="end" :person="person" /></template>
  </PeopleShelf>
  <div v-if="picking" class="bar" data-part="arrange-bar">
    <span class="n">{{ t('common.find.picked', { n: picked.length }) }}</span>
    <GlassButton variant="ghost" size="sm" data-act="pin" :disabled="!picked.length" @click="emit('file', [...picked], { pinned: !allPinned })"><Icon name="star" :size="15" />{{ t(picked.length && allPinned ? 'common.find.unpin' : 'common.find.pinned') }}</GlassButton>
    <GlassButton size="sm" data-act="tags" :disabled="!picked.length" @click="openTags"><Icon name="tag" :size="15" />{{ t('common.find.tags') }}</GlassButton>
  </div>
  <ChoiceSheet v-model:open="sorting" v-model="find.sort" :title="t('common.find.sort')" :options="sorts" />
  <BottomSheet v-model:open="tagging" :title="t('common.find.tagThem', { n: picked.length })">
    <TagField v-model="tags" :label="t('common.find.tags')" :known="known" class="field" />
    <template #actions><GlassButton block data-act="save-tags" @click="saveTags">{{ t('common.save') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .tools { min-height: 34px; display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
  .sort { min-height: 34px; display: inline-flex; align-items: center; gap: 5px; font-size: 13px; color: var(--text-soft); }
  .sort:hover { color: inherit; }
  .gap { flex: 1; }
  .bar { position: sticky; bottom: 4px; z-index: 3; display: flex; align-items: center; gap: 8px; margin-top: 18px; padding: 8px 8px 8px 18px; border: 1px solid var(--glass-border); border-radius: 26px; background: var(--glass-solid); box-shadow: var(--glass-shadow); }
  .n { flex: 1; font-size: 13.5px; }
  .field { min-height: 190px; padding-bottom: 10px; }
}
</style>
