<script setup lang="ts">
// 動態的圖：和字對齊同一欄。好幾張時旁邊露出下一張，左右滑（電腦用箭頭）。點兩下喜歡，點一下放大。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { useTaps } from '../composables/useTaps'
import { mediaOf } from '../logic/look'
import type { SpacePost } from '../types'
import HeartBurst from './HeartBurst.vue'
import PhotoViewer from './PhotoViewer.vue'
import SpacePhoto from './SpacePhoto.vue'

const props = defineProps<{ post: SpacePost }>()
const emit = defineEmits<{ like: [] }>()
const { t } = useI18n()
const items = computed(() => mediaOf(props.post))
const track = ref<HTMLElement>()
const at = ref(0)
const viewing = ref(-1)
const { burst, tap } = useTaps(() => emit('like'), (i) => { viewing.value = i })
/** 一張圖加上中間的空隙有多寬。 */
const GAP = 8
const pace = (el: HTMLElement): number => Math.max(1, (el.firstElementChild?.clientWidth ?? 0) + GAP)
function onScroll(): void {
  const el = track.value
  if (el) at.value = Math.min(items.value.length - 1, Math.round(el.scrollLeft / pace(el)))
}
const step = (n: number): void => { track.value?.scrollTo({ left: (at.value + n) * pace(track.value), behavior: 'smooth' }) }
</script>

<template>
  <div class="media" :data-kind="post.images?.length ? 'photo' : 'scene'" :class="{ many: items.length > 1 }">
    <div ref="track" class="track" @scroll.passive="onScroll">
      <button v-for="(p, i) in items" :key="i" type="button" class="one" :aria-label="t('space.viewPhoto', { n: i + 1 })" @click="tap(i)"><SpacePhoto v-bind="p" /></button>
    </div>
    <HeartBurst :n="burst" />
    <template v-if="items.length > 1">
      <button v-if="at > 0" type="button" class="step prev" :aria-label="t('space.prevPhoto')" @click="step(-1)"><Icon name="back" :size="18" /></button>
      <button v-if="at < items.length - 1" type="button" class="step next" :aria-label="t('space.nextPhoto')" @click="step(1)"><Icon name="forward" :size="18" /></button>
      <span class="dots" aria-hidden="true"><i v-for="(_, i) in items" :key="i" :data-state="i === at ? 'on' : undefined" /></span>
    </template>
    <PhotoViewer v-model="viewing" :items="items" />
  </div>
</template>

<style scoped>
@layer features {
  .media { position: relative; }
  .track { display: flex; gap: 8px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
  .track::-webkit-scrollbar { display: none; }
  .one { flex: none; width: 100%; border-radius: 14px; scroll-snap-align: start; scroll-snap-stop: always; touch-action: manipulation; }
  .many .one { width: 86%; }
  .media[data-kind='photo'] .one { aspect-ratio: 1; }
  .media[data-kind='scene'] { max-width: 440px; }
  .media[data-kind='scene'] .one :deep(.pic) { flex: none; aspect-ratio: 5 / 2; }
  .step { position: absolute; top: calc(50% - 26px); width: 36px; height: 36px; display: none; place-items: center; border-radius: 50%; background: rgb(var(--paper-ink-rgb) / 0.5); color: rgb(var(--paper-base-rgb)); }
  .prev { left: 10px; }
  .next { right: 10px; }
  @media (hover: hover) and (pointer: fine) { .step { display: grid; } }
  .dots { display: flex; justify-content: center; gap: 5px; padding-top: 10px; }
  .dots i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; opacity: 0.3; transition: opacity 0.2s; }
  .dots i[data-state='on'] { opacity: 0.85; }
  @container phone (max-width: 699px) and (max-height: 700px) { .media[data-kind='photo'] .one { aspect-ratio: 5 / 4; } }
}
</style>
