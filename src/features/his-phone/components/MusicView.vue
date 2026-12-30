<script setup lang="ts">
// 他的音樂：最後聽的那首放大，下面是最近播放。點「播放」到「音樂」裡找同一首。
import { computed, onMounted } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { hashOf } from '@/core/scenes'
import { Icon } from '@/ui'
import { usePeek } from '../composables/usePeek'
import { useWhen } from '../composables/useWhen'
import { shotTone, wallOf } from '../logic/wall'
import type { Song } from '../types'
import AppPage from './AppPage.vue'
import AskButton from './AskButton.vue'
import ViewArt from './ViewArt.vue'

const props = defineProps<{ data: Song[] }>()
const { t } = useI18n()
const when = useWhen()
const { saw } = usePeek()
const now = computed(() => props.data[0])
const play = (s: Song): object => featureRoute('music', 'home', { q: [s.name, s.artist].filter(Boolean).join(' ') })
onMounted(() => { if (now.value) saw(t('his-phone.seen.song', { name: now.value.name })) })
</script>

<template>
  <AppPage :title="t('his-phone.apps.music')">
    <template v-if="now">
      <div class="now">
        <div class="cover" :data-tone="shotTone(now.name)"><ViewArt :view="wallOf(now.name)" photo :seed="hashOf(now.name)" /><span class="eq" aria-hidden="true"><i v-for="i in 4" :key="i" /></span></div>
        <p class="small">{{ t('his-phone.music.last', { time: when(now.at) }) }}</p>
        <h2>{{ now.name }}</h2><p class="by">{{ now.artist }}</p>
        <div class="acts">
          <RouterLink v-if="isUsable('music')" class="play" :to="play(now)"><Icon name="play" :size="17" />{{ t('his-phone.music.play') }}</RouterLink>
          <AskButton :title="now.name" :note="now.artist" :text="t('his-phone.ask.song', { name: now.name, author: now.artist })" />
        </div>
      </div>
      <h3 v-if="data.length > 1">{{ t('his-phone.music.recent') }}</h3>
      <component :is="isUsable('music') ? 'RouterLink' : 'div'" v-for="s in data.slice(1)" :key="s.id" :to="play(s)" class="song" data-part="list-row">
        <span class="mini" :data-tone="shotTone(s.name)"><ViewArt :view="wallOf(s.name)" photo :seed="hashOf(s.name)" /></span>
        <span class="words"><b>{{ s.name }}</b><span>{{ s.artist }}</span></span><time>{{ when(s.at) }}</time>
      </component>
    </template>
    <p v-else class="none">{{ t('common.empty') }}</p>
  </AppPage>
</template>

<style scoped>
@layer features {
  .now { padding: 4px 0 22px; display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
  .cover { position: relative; width: min(60cqw, 250px); aspect-ratio: 1; margin-bottom: 14px; border-radius: 22px; overflow: hidden; box-shadow: 0 22px 40px -22px rgb(var(--his-shade-rgb) / 0.7); }
  .eq { position: absolute; right: 14px; bottom: 14px; height: 22px; display: flex; align-items: flex-end; gap: 3px; }
  .eq i { width: 4px; height: 100%; border-radius: 2px; background: rgb(var(--his-ink-rgb)); transform-origin: bottom; animation: beat 1.1s ease-in-out infinite; }
  .eq i:nth-child(2) { animation-delay: -0.7s; } .eq i:nth-child(3) { animation-delay: -0.35s; } .eq i:nth-child(4) { animation-delay: -0.9s; }
  .small { font-size: 12.5px; color: rgb(var(--his-text-rgb) / 0.55); }
  h2 { font-size: 23px; font-weight: 600; line-height: 1.35; }
  .by { font-size: 15px; color: rgb(var(--his-text-rgb) / 0.62); }
  .acts { margin-top: 12px; display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
  .play { height: 40px; padding: 0 20px; display: inline-flex; align-items: center; gap: 7px; border-radius: 20px; font-size: 14.5px; font-weight: 500; text-decoration: none; color: rgb(var(--his-ink-rgb)); background: var(--his-accent); }
  .play svg { fill: currentColor; }
  h3 { padding: 6px 2px 8px; font-size: 17px; font-weight: 600; }
  .song { min-height: 62px; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
  .mini { width: 48px; height: 48px; flex: none; border-radius: 10px; overflow: hidden; }
  .words { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 13.5px; color: rgb(var(--his-text-rgb) / 0.58); }
  .words b { font-size: 15.5px; font-weight: 500; color: rgb(var(--his-text-rgb)); }
  .words > * { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  time { flex: none; font-size: 12.5px; color: rgb(var(--his-text-rgb) / 0.5); }
  .none { padding: 60px 0; text-align: center; font-size: 15px; color: rgb(var(--his-text-rgb) / 0.55); }
  @keyframes beat { 0%, 100% { transform: scaleY(0.28); } 50% { transform: scaleY(1); } }
  @media (prefers-reduced-motion: reduce) { .eq i { animation: none; transform: scaleY(0.6); } }
}
</style>
