<script setup lang="ts">
// 正在放的歌，和上一首、暫停、下一首。
import { computed } from 'vue'
import type { Jukebox } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'

const props = defineProps<{ box: Jukebox }>()
const { t } = useI18n()
const song = computed(() => props.box.song())
const playing = computed(() => props.box.playing())
</script>

<template>
  <div v-if="song" class="now" data-part="now-song" :data-state="playing ? 'on' : 'off'">
    <span class="cover" :style="{ background: song.cover }" />
    <span class="text"><span class="title">{{ song.title }}</span><span class="artist">{{ song.artist }}</span></span>
    <button type="button" :aria-label="t('pomodoro.sound.prev')" @click="box.move(-1)"><Icon name="prev" :size="18" /></button>
    <button type="button" class="main" :aria-label="t(playing ? 'pomodoro.sound.pause' : 'pomodoro.sound.play')" @click="box.toggle()"><Icon :name="playing ? 'pause' : 'play'" :size="18" /></button>
    <button type="button" :aria-label="t('pomodoro.sound.next')" @click="box.move(1)"><Icon name="next" :size="18" /></button>
  </div>
</template>

<style scoped>
@layer features {
  .now { min-height: 62px; padding: 8px 8px 8px 10px; display: flex; align-items: center; gap: 4px; border: 1px solid var(--row-border); border-radius: 18px; background: var(--row-bg); }
  .cover { width: 44px; height: 44px; flex: none; border-radius: 11px; }
  .text { flex: 1; min-width: 0; margin-inline: 8px 4px; display: flex; flex-direction: column; line-height: 1.45; }
  .title, .artist { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .title { font-size: 14px; }
  .artist { font-size: 12px; opacity: 0.8; }
  button { width: 40px; height: 44px; flex: none; display: grid; place-items: center; border-radius: 50%; color: inherit; }
  .main { height: 40px; background: var(--pill-bg); color: var(--pill-text); }
}
</style>
