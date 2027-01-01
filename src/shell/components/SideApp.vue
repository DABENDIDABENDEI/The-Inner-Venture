<script setup lang="ts">
// 側邊欄裡的一個 App：小圖示加名字。編輯時點一下打開自訂外觀，右邊可以刪掉。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import { useItemLook } from '../composables/useItemLook'
import BadgeCount from './BadgeCount.vue'
import type { ResolvedApp } from '../composables/useHomeItems'

const props = defineProps<{ app: ResolvedApp; editing?: boolean; selected?: boolean }>()
defineEmits<{ pick: []; remove: [] }>()
const { t } = useI18n()
const look = useItemLook(() => props.app.key)
const name = computed(() => look.value.name || t(props.app.label))
</script>

<template>
  <component
    :is="editing ? 'div' : 'RouterLink'" :to="editing ? undefined : app.to" class="app" data-part="side-app" :data-app="app.key" :data-home-key="app.key"
    :data-state="selected ? 'selected' : editing ? 'editing' : undefined"
  >
    <span class="img" :class="{ art: look.art }" v-bind="look.tile">
      <img v-if="look.img || look.art" :src="look.img || look.art" :data-art-set="look.artSet" alt="" draggable="false">
      <Icon v-else :name="look.line || (app.icon as IconName)" :size="21" />
    </span>
    <span class="name">{{ name }}</span>
    <BadgeCount v-if="!editing" :app="app.key" class="count" />
    <template v-if="editing">
      <button type="button" class="cover" :aria-label="t('shell.edit.customize', { name })" @click="$emit('pick')" />
      <button v-if="!selected" type="button" class="minus" :aria-label="t('shell.edit.remove', { name })" @click="$emit('remove')">−</button>
    </template>
  </component>
</template>

<style scoped>
@layer components {
  .app {
    position: relative; flex: none; height: 48px; padding: 0 12px; display: flex; align-items: center; gap: 12px; border-radius: 16px;
    color: inherit; text-decoration: none; font-size: 14px;
  }
  .img { flex: none; width: 34px; height: 34px; border-radius: 10px; overflow: hidden; display: grid; place-items: center; }
  .img img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .img[data-plate] { --rim: 3px; }
  .img.art { padding: 1px; background: var(--art-plate, none); }
  .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .count { position: static; margin-inline-start: auto; }
  .cover { position: absolute; inset: 0; border-radius: inherit; cursor: grab; }
  .app[data-state='selected'] .cover { outline: 1.5px dashed currentColor; outline-offset: -2px; }
  .minus {
    position: absolute; right: 8px; top: 12px; width: 24px; height: 24px; border-radius: 50%;
    background: var(--pill-bg); color: var(--pill-text); font-size: 16px; line-height: 1; text-shadow: none;
    display: flex; align-items: center; justify-content: center;
  }
  .app:focus-visible { background: rgb(var(--ink-rgb) / 0.16); }
  .app:active { background: rgb(var(--ink-rgb) / 0.24); }
  @media (hover: hover) { .app:hover { background: rgb(var(--ink-rgb) / 0.16); } }
}
</style>
