<script setup lang="ts">
// 主頁的動態用格子看或一則一則看，記住上次選的。
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { writeSetting } from '@/core/storage'

const view = defineModel<'grid' | 'list'>({ required: true })
const props = defineProps<{ place: 'me' | 'person' }>()
const { t } = useI18n()
const VIEWS = [{ id: 'grid', icon: 'grid' }, { id: 'list', icon: 'list' }] as const
function choose(id: 'grid' | 'list'): void {
  view.value = id
  writeSetting(`space.view.${props.place}`, id)
}
</script>

<template>
  <div class="views" role="radiogroup" :aria-label="t('space.view.label')">
    <button v-for="v in VIEWS" :key="v.id" type="button" role="radio" :aria-checked="view === v.id" :aria-label="t(`space.view.${v.id}`)" @click="choose(v.id)"><Icon :name="v.icon" :size="20" /></button>
  </div>
</template>

<style scoped>
@layer features {
  .views { display: flex; border-top: 1px solid var(--hairline); }
  button { position: relative; flex: 1; height: 46px; display: grid; place-items: center; opacity: 0.6; }
  button:hover, button[aria-checked='true'] { opacity: 1; }
  button[aria-checked='true']::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--accent); }
}
</style>
