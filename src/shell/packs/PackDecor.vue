<script setup lang="ts">
// 套組在組件外面加的小裝飾（小熊耳朵、餅乾表情、泡泡尾巴…）。只是裝飾，不擋點擊。
import { computed } from 'vue'
import { artSet, artUrl, type PackId } from './packs'

const props = defineProps<{ pack: PackId; feature: string }>()
const DECOR: Partial<Record<PackId, Record<string, { art: string; at: string }[]>>> = {
  cookie: {
    'photo-wall': [{ art: 'ear', at: 'ear left' }, { art: 'ear', at: 'ear right' }],
    notes: [{ art: 'face', at: 'face' }],
    calendar: [{ art: 'ring', at: 'ring left' }, { art: 'ring', at: 'ring right' }],
    sms: [{ art: 'tail', at: 'tail' }],
  },
  blob: {
    'photo-wall': [{ art: 'sprig', at: 'sprig' }],
    calendar: [{ art: 'sprig', at: 'sprig' }],
    music: [{ art: 'sprig', at: 'sprig' }],
  },
  ink: {
    'photo-wall': [{ art: 'sparkle', at: 'sparkle' }],
    notes: [{ art: 'swash', at: 'swash' }],
    calendar: [{ art: 'peek', at: 'peek' }],
    music: [{ art: 'sparkle', at: 'sparkle' }],
    pomodoro: [{ art: 'sparkle', at: 'sparkle' }],
  },
  plush: {
    'photo-wall': [{ art: 'ears-oat', at: 'ears' }],
    calendar: [{ art: 'peek', at: 'peek' }],
    notes: [{ art: 'paws', at: 'paws' }],
    music: [{ art: 'ears-blue', at: 'ears' }],
    pomodoro: [{ art: 'ears-pink', at: 'ears' }],
  },
}
const list = computed(() => DECOR[props.pack]?.[props.feature] ?? [])
</script>

<template>
  <img v-for="d in list" :key="d.at" :src="artUrl(`${pack}-decor/${d.art}`)" :data-art-set="artSet(artUrl(`${pack}-decor/${d.art}`))" alt="" class="decor" :class="d.at" draggable="false">
</template>

<style scoped>
@layer components {
  .decor { position: absolute; pointer-events: none; }
  .sprig { z-index: 2; right: -9px; top: -22px; width: 34px; rotate: 18deg; }
  .ear { z-index: -1; top: -15px; width: 46px; }
  .ear.left { left: 4px; }
  .ear.right { right: 4px; }
  .sparkle { z-index: 2; right: -8px; top: -16px; width: 38px; }
  .peek { z-index: 1; right: 26px; top: -23px; width: 50px; }
  /* 側邊欄會捲動，超出卡片上緣會被切掉，改坐在卡片裡面。 */
  @container side-column (min-width: 0) { .peek { top: auto; bottom: 0; } }
  .swash { z-index: 1; right: 22px; bottom: 12px; width: min(84px, 34%); }
  /* 耳朵和卡片同色，下緣藏在卡片後面，像從卡片長出來。 */
  .ears { z-index: -1; left: 50%; top: -21px; width: min(168px, 100% - 12px); translate: -50% 0; }
  @container side-column (min-width: 0) { .ears { display: none; } }
  .paws { z-index: 1; right: 18px; bottom: -7px; width: 66px; }
  .face { z-index: 1; right: 34px; bottom: 9px; width: 42px; }
  .ring { z-index: 1; top: -8px; width: 12px; }
  .ring.left { left: 26%; }
  .ring.right { right: 26%; }
  .tail { z-index: -1; left: 30px; bottom: -13px; width: 34px; }
}
</style>
