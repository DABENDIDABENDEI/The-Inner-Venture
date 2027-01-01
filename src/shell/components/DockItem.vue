<script setup lang="ts">
// Dock 上的一個 App。編輯時點一下打開自訂外觀（換圖示、改名字）。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, type IconName } from '@/ui'
import { useItemLook } from '../composables/useItemLook'
import BadgeCount from './BadgeCount.vue'
import type { ResolvedApp } from '../composables/useHomeItems'

const props = defineProps<{ app: ResolvedApp; editing?: boolean; selected?: boolean }>()
defineEmits<{ pick: [] }>()
const { t } = useI18n()
const look = useItemLook(() => props.app.key)
const name = computed(() => look.value.name || t(props.app.label))
</script>

<template>
  <component
    :is="editing ? 'button' : 'RouterLink'" :to="editing ? undefined : app.to" :type="editing ? 'button' : undefined" class="item" data-part="dock-item" :data-app="app.key"
    :data-state="selected ? 'selected' : undefined" :aria-label="editing ? t('shell.edit.customize', { name }) : undefined" @click="editing && $emit('pick')"
  >
    <span class="pic" :class="{ art: look.art }" v-bind="look.tile">
      <img v-if="look.img || look.art" :src="look.img || look.art" :data-art-set="look.artSet" alt="" draggable="false">
      <Icon v-else :name="look.line || (app.icon as IconName)" />
    </span>
    <BadgeCount v-if="!editing" :app="app.key" class="count" />
    <span class="name">{{ name }}</span>
  </component>
</template>

<style scoped>
@layer components {
  .item {
    position: relative; min-width: 0; width: 64px; height: 58px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
    color: inherit; text-decoration: none; text-shadow: inherit; font-size: 11px; font-weight: var(--weight-regular); line-height: 1.4;
  }
  .pic { width: 34px; height: 34px; border-radius: 10px; overflow: hidden; display: grid; place-items: center; }
  /* 線條圖示沒有底板時和文字靠近一點。 */
  .pic:not([data-mat], :has(img)) { height: 24px; overflow: visible; }
  .pic.art { padding: 1px; background: var(--art-plate, none); }
  .pic[data-plate] { --rim: 3px; padding: 0; }
  .pic img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .count { inset: 0 6px auto auto; }
  .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .item[data-state='selected'] { outline: 1.5px dashed currentColor; outline-offset: 2px; border-radius: 14px; }
}
</style>
