<script setup lang="ts">
// 專注時的聲音：白噪音和音樂，可以一起開。音樂選一個歌單，跟著專注播放和停止。
import { computed, shallowRef, watch } from 'vue'
import { featureRoute, useJukebox, type JukeboxList } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { BottomSheet, Icon, SegPick } from '@/ui'
import { noiseOn } from '../logic/noise'
import { options } from '../logic/options'
import { NOISES, type Noise } from '../types'
import NowSong from './NowSong.vue'

const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const box = useJukebox()
const lists = shallowRef<JukeboxList[]>([])
watch([open, box], async ([on, b]) => {
  if (!on || !b) return
  try { lists.value = await b.lists() } catch (err) { console.warn('[pomodoro] lists failed', err) }
}, { immediate: true })

const OFF = 'off'
const noises = computed(() => [{ v: OFF, label: t('pomodoro.sound.off') }, ...NOISES.map((v) => ({ v, label: t(`pomodoro.noise.${v}`) }))])
const noise = computed<string>({
  get: () => (noiseOn.value ? options.value.noise : OFF),
  set: (v) => {
    noiseOn.value = v !== OFF
    if (v !== OFF) options.value = { ...options.value, noise: v as Noise }
  },
})
const chosen = computed(() => options.value.music?.id)
const groups = computed(() => (['mine', 'charts'] as const).map((id) => ({ id, items: lists.value.filter((x) => x.group === id) })).filter((g) => g.items.length))
function pick(list?: JukeboxList): void {
  options.value = { ...options.value, music: list && { id: list.id, name: list.name } }
  if (list) void box.value?.play(list.id)
  else box.value?.pause()
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('pomodoro.sound.title')">
    <div class="col">
      <section>
        <h3>{{ t('pomodoro.whiteNoise') }}</h3>
        <SegPick v-model="noise" block :label="t('pomodoro.whiteNoise')" :options="noises" />
        <p class="hint">{{ t('pomodoro.sound.noiseHint') }}</p>
      </section>
      <section v-if="box" data-part="focus-music">
        <h3>{{ t('pomodoro.sound.music') }}</h3>
        <NowSong v-if="box.song()" :box="box" />
        <p class="hint">{{ t('pomodoro.sound.musicHint') }}</p>
        <div role="radiogroup" :aria-label="t('pomodoro.sound.music')">
          <button type="button" role="radio" class="row" :aria-checked="!chosen" @click="pick()"><span class="cover none"><Icon name="volume-off" :size="18" /></span><span class="name">{{ t('pomodoro.sound.none') }}</span><Icon v-if="!chosen" name="check" :size="18" /></button>
          <template v-for="g in groups" :key="g.id">
            <p class="group">{{ t(`pomodoro.sound.${g.id}`) }}</p>
            <button v-for="x in g.items" :key="x.id" type="button" role="radio" class="row" :aria-checked="chosen === x.id" :data-list="x.id" @click="pick(x)">
              <span class="cover" :style="{ background: x.cover }" /><span class="name">{{ x.name }}</span><small v-if="x.count">{{ t('pomodoro.sound.songs', { n: x.count }) }}</small><Icon v-if="chosen === x.id" name="check" :size="18" />
            </button>
          </template>
        </div>
        <RouterLink class="more" :to="featureRoute(box.link.feature, box.link.screen)"><Icon name="search" :size="16" />{{ t('pomodoro.sound.more') }}</RouterLink>
      </section>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .col { display: flex; flex-direction: column; gap: 22px; padding-bottom: 4px; }
  section { display: flex; flex-direction: column; gap: 9px; }
  h3 { font-size: 14px; font-weight: var(--weight-regular); }
  .hint { font-size: 12px; line-height: 1.6; opacity: 0.8; }
  .group { margin: 12px 0 2px; font-size: 12px; opacity: 0.8; }
  .row { width: 100%; min-height: 56px; display: flex; align-items: center; gap: 12px; color: inherit; text-align: left; font-size: 14px; }
  .row + .row { border-top: 1px solid var(--hairline); }
  .row[aria-checked='true'] { color: var(--accent); }
  .cover { width: 42px; height: 42px; flex: none; border-radius: 10px; }
  .none { display: grid; place-items: center; border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  small { flex: none; font-size: 12px; opacity: 0.8; }
  .more { min-height: 46px; display: flex; align-items: center; justify-content: center; gap: 7px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); color: inherit; font-size: 13.5px; text-decoration: none; }
}
</style>
