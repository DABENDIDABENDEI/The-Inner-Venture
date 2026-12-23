<script setup lang="ts">
// 動態的圖：滿版，一次看一張，左右滑（電腦用箭頭）。點兩下喜歡，點一下放大。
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
function onScroll(): void {
  const el = track.value
  if (el) at.value = Math.round(el.scrollLeft / Math.max(1, el.clientWidth))
}
const step = (n: number): void => { track.value?.scrollTo({ left: (at.value + n) * track.value.clientWidth, behavior: 'smooth' }) }
</script>

<template>
  <div class="media" :data-kind="post.images?.length ? 'photo' : 'scene'">
    <div ref="track" class="track" @scroll.passive="onScroll">
      <button v-for="(p, i) in items" :key="i" type="button" class="one" :aria-label="t('space.viewPhoto', { n: i + 1 })" @click="tap(i)"><SpacePhoto v-bind="p" /></button>
    </div>
    <HeartBurst :n="burst" />
    <template v-if="items.length > 1">
      <span class="count" aria-hidden="true">{{ t('space.photoOf', { n: at + 1, all: items.length }) }}</span>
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
  .track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
  .track::-webkit-scrollbar { display: none; }
  .one { flex: none; width: 100%; aspect-ratio: 1; scroll-snap-align: start; scroll-snap-stop: always; touch-action: manipulation; }
  .media[data-kind='scene'] .one { aspect-ratio: 4 / 3; }
  .one :deep([data-part='photo']) { border-width: 1px 0; border-radius: 0; }
  .count { position: absolute; right: 12px; top: 12px; padding: 3px 10px; border-radius: var(--radius-pill); background: rgb(var(--paper-ink-rgb) / 0.55); color: rgb(var(--paper-base-rgb)); font-size: 12px; text-shadow: none; }
  .step { position: absolute; top: calc(50% - 26px); width: 36px; height: 36px; display: none; place-items: center; border-radius: 50%; background: rgb(var(--paper-ink-rgb) / 0.5); color: rgb(var(--paper-base-rgb)); }
  .prev { left: 10px; }
  .next { right: 10px; }
  @media (hover: hover) and (pointer: fine) { .step { display: grid; } }
  .dots { display: flex; justify-content: center; gap: 5px; padding-top: 10px; }
  .dots i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: 0.35; transition: opacity 0.2s; }
  .dots i[data-state='on'] { background: var(--accent); opacity: 1; }
  @container phone (max-width: 699px) and (max-height: 700px) { .one { aspect-ratio: 5 / 4; } }
}
</style>
