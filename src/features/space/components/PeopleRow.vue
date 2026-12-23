<script setup lang="ts">
// 一排人：角色和你關注的路人。有新動態的頭像外面亮一圈，點了去他的主頁。
import { useI18n } from '@/core/i18n'
import { personRoute } from '../logic/look'
import type { Someone, SpacePerson } from '../types'
import Face from './Face.vue'

export interface RowPerson { by: Someone; who: SpacePerson; fresh: boolean }
defineProps<{ people: RowPerson[] }>()
const { t } = useI18n()
</script>

<template>
  <nav v-if="people.length" class="people" :aria-label="t('space.people')">
    <component :is="personRoute(p.by) ? 'RouterLink' : 'span'" v-for="p in people" :key="p.by.characterId ?? p.by.passerId" :to="personRoute(p.by)" class="one" :data-person="p.by.characterId ?? p.by.passerId" :data-state="p.fresh ? 'new' : undefined">
      <Face :who="p.who" :by="p.by" :size="52" still /><span class="name">{{ p.who.name }}</span><span v-if="p.fresh" class="sr">{{ t('space.hasNew') }}</span>
    </component>
  </nav>
</template>

<style scoped>
@layer features {
  .people { display: flex; gap: 6px; margin: 0 -4px 12px; padding: 5px 4px; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
  .people::-webkit-scrollbar { display: none; }
  .one { position: relative; flex: none; width: 70px; display: flex; flex-direction: column; align-items: center; gap: 7px; color: inherit; text-decoration: none; }
  .one[data-state='new'] :deep([data-part='avatar']) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .name { max-width: 100%; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
}
</style>
