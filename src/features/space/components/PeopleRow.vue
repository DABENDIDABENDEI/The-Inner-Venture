<script setup lang="ts">
// 最上面一排人：第一個是你自己（點了發一則），後面是角色和關注的路人。有新動態的頭像外面亮一圈，點了去他的主頁。
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'
import { personRoute } from '../logic/look'
import type { Someone, SpaceHome, SpacePerson } from '../types'
import Face from './Face.vue'

export interface RowPerson { by: Someone; who: SpacePerson; fresh: boolean }
defineProps<{ people: RowPerson[]; me: SpaceHome['me'] }>()
const emit = defineEmits<{ compose: [] }>()
const { t } = useI18n()
</script>

<template>
  <nav class="people" :aria-label="t('space.people')">
    <button type="button" class="one" @click="emit('compose')"><span class="ring"><AvatarBlob :seed="me.seed" :size="58" shape="round" /><span class="add"><Icon name="plus" :size="13" /></span></span><span class="name">{{ t('space.writeOne') }}</span></button>
    <component :is="personRoute(p.by) ? 'RouterLink' : 'span'" v-for="p in people" :key="p.by.characterId ?? p.by.passerId" :to="personRoute(p.by)" class="one" :data-person="p.by.characterId ?? p.by.passerId" :data-state="p.fresh ? 'new' : undefined">
      <span class="ring"><Face :who="p.who" :by="p.by" :size="58" still /></span><span class="name">{{ p.who.name }}</span><span v-if="p.fresh" class="sr">{{ t('space.hasNew') }}</span>
    </component>
  </nav>
</template>

<style scoped>
@layer features {
  .people { display: flex; gap: 4px; padding: 14px 10px 12px; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
  .people::-webkit-scrollbar { display: none; }
  .one { position: relative; flex: none; width: 80px; display: flex; flex-direction: column; align-items: center; gap: 6px; color: inherit; text-decoration: none; }
  .ring { position: relative; padding: 3px; border: 2px solid rgb(var(--line-rgb) / 0.35); border-radius: 50%; }
  .one[data-state='new'] .ring { border-color: transparent; background: linear-gradient(var(--panel-bg), var(--panel-bg)) padding-box, linear-gradient(35deg, rgb(var(--lemon-rgb)), rgb(var(--rose-rgb)), rgb(var(--lilac-rgb))) border-box; }
  .add { position: absolute; right: 0; bottom: 0; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; background: var(--pill-bg); color: var(--pill-text); }
  .name { max-width: 100%; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
}
</style>
