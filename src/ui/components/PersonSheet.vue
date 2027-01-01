<script setup lang="ts">
// 選人的抽屜：頭像、名字、一句說明，目前的那位打勾。人多的時候上面有搜尋和標籤，最近聊天的在前。換角色和換身分共用。
import { watch } from 'vue'
import type { Person } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { FEW, usePeople } from '../composables/usePeople'
import AvatarBlob from './AvatarBlob.vue'
import BottomSheet from './BottomSheet.vue'
import EmptyState from './EmptyState.vue'
import Icon from './Icon.vue'
import PeopleBar from './PeopleBar.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ title: string; hint?: string; items: Person[]; current?: string }>()
const emit = defineEmits<{ pick: [id: string] }>()
const { t } = useI18n()
const find = usePeople(() => props.items)
watch(open, (on) => { if (on) find.clear() })
function pick(id: string): void {
  open.value = false
  emit('pick', id)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <p v-if="hint" class="hint">{{ hint }}</p>
    <PeopleBar v-if="items.length > FEW" :find="find" />
    <EmptyState v-if="items.length && !find.shown.length" :text="t('common.find.none')" />
    <div class="list" role="radiogroup" :aria-label="title">
      <button v-for="p in find.shown" :key="p.id" type="button" role="radio" class="person" :aria-checked="p.id === current" :data-person="p.id" @click="pick(p.id)">
        <AvatarBlob :seed="p.seed" :asset-id="p.avatarId" :size="44" shape="round" />
        <span class="txt"><span class="name">{{ p.name }}</span><span v-if="p.note" class="note">{{ p.note }}</span></span>
        <Icon v-if="p.id === current" name="check" :size="20" class="on" />
      </button>
    </div>
    <slot />
  </BottomSheet>
</template>

<style scoped>
@layer components {
  .hint { margin: -4px 0 12px; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .list { display: flex; flex-direction: column; gap: 8px; padding-bottom: 12px; }
  .person { width: 100%; min-height: 62px; display: flex; align-items: center; gap: 12px; padding: 8px 14px; text-align: start; border: 1px solid var(--row-border); border-radius: 18px; background: var(--row-bg); }
  .person[aria-checked='true'] { border-color: var(--accent); }
  .person:hover { border-color: currentColor; }
  .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .name { font-size: 15px; }
  .name, .note { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .note { font-size: 12.5px; opacity: 0.85; }
  .on { flex: none; color: var(--accent); }
}
</style>
