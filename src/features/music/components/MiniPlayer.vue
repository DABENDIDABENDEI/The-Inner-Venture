<script setup lang="ts">
// 迷你播放器：平常是一條，點一下展開成小卡（封面＋唱片、進度、控制）。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon, useEscape } from '@/ui'
import IconBtn from './IconBtn.vue'
import QueueSheet from './QueueSheet.vue'
import ProgressBar from './ProgressBar.vue'
import PlayerControls from './PlayerControls.vue'
import { useFaves } from '../composables/useFaves'
import { usePlayback } from '../composables/usePlayback'
import { coverOf } from '../logic/covers'
import { mss } from '../logic/text'

const { t } = useI18n()
const pb = usePlayback()
const { isFaved, toggleFave } = useFaves()
const open = ref(false)
const queueOpen = ref(false)
useEscape(open)
const tr = pb.track
</script>

<template>
  <section v-if="tr" class="mini" :data-back-panel="open || undefined" :class="{ open }" :aria-label="t('music.mini.label')" data-part="mini-player">
    <div class="bar" :inert="open">
      <button type="button" class="info" :aria-label="t('music.mini.expand', { title: tr.title })" :aria-expanded="false" @click="open = true">
        <span class="dot" :style="{ background: coverOf(tr, 46) }" />
        <span class="txt"><span class="ttl">{{ tr.title }}</span><span class="sub">{{ tr.artist }} · {{ mss(pb.position.value) }} / {{ mss(pb.duration.value) }}</span></span>
      </button>
      <IconBtn :icon="pb.active.value ? 'pause' : 'play'" :label="pb.active.value ? t('music.pause') : t('music.play')" class="solid" @click="pb.toggle()" />
      <IconBtn icon="list" :label="t('music.queue')" @click="queueOpen = true" />
    </div>
    <div class="full" :inert="!open">
      <div class="top">
        <RouterLink :to="featureRoute('music', 'player')" class="link" :aria-label="t('music.mini.openPlayer')">
          <span class="art">
            <span class="vinyl"><span class="lbl" :style="{ background: coverOf(tr, 20) }" /></span>
            <span class="sq" :style="{ background: coverOf(tr, 76) }" />
          </span>
          <span class="txt"><span class="big">{{ tr.title }}</span><span class="sub">{{ tr.artist }}</span><span v-if="pb.queue.value.from" class="sub2">{{ t('music.from', { name: pb.queue.value.from.name }) }}</span></span>
        </RouterLink>
        <button type="button" class="fold" :aria-label="t('music.mini.collapse')" :aria-expanded="true" @click="open = false"><Icon name="down" :size="20" /></button>
      </div>
      <ProgressBar class="pg" :progress="pb.progress.value" :position="pb.position.value" :duration="pb.duration.value" :label="t('music.progress')" @seek="pb.seekTo" />
      <PlayerControls
        class="ctl" :playing="pb.active.value" :big="50" lead="fav" :faved="isFaved(tr)" list
        @toggle="pb.toggle()" @prev="pb.move(-1)" @next="pb.move(1)" @fav="toggleFave(tr)" @list="queueOpen = true"
      />
    </div>
    <QueueSheet v-model:open="queueOpen" />
  </section>
</template>

<style scoped>
@layer features {
  .mini {
    position: relative; overflow: hidden; height: 64px; border-radius: 32px;
    border: 1px solid var(--glass-border); background: var(--panel-bg); box-shadow: var(--glass-shadow);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .mini.open { height: 212px; border-radius: 28px; }
  @container phone (max-height: 350px) { .mini.open { max-height: calc(100cqh - var(--safe-top) - var(--safe-bottom) - 72px); overflow-y: auto; } }
  .bar { position: absolute; inset: auto 0 0; height: 64px; padding: 0 8px 0 10px; display: flex; align-items: center; gap: 6px; }
  .open .bar { opacity: 0; pointer-events: none; }
  .info { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; gap: 12px; text-align: left; color: inherit; }
  .dot { width: 46px; height: 46px; flex: none; border-radius: 50%; border: 5px solid rgb(var(--well-rgb) / 0.85); box-shadow: 0 0 0 1px rgb(var(--line-rgb) / 0.5), 0 0 12px rgb(var(--halo-rgb) / 0.6); }
  .txt { min-width: 0; display: flex; flex-direction: column; }
  .ttl { font-size: 14px; font-weight: var(--weight-regular); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: 11px; opacity: 0.9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .solid :deep(svg) { fill: currentColor; }
  .full { position: absolute; inset: 0 0 auto; height: 212px; padding: 16px 16px 12px; display: flex; flex-direction: column; opacity: 0; transform: translateY(16px); pointer-events: none; }
  .open .full { opacity: 1; transform: none; pointer-events: auto; }
  .top { display: flex; align-items: flex-start; gap: 6px; }
  .link { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; color: inherit; text-decoration: none; }
  .art { position: relative; width: 104px; height: 76px; flex: none; }
  .vinyl { position: absolute; left: 34px; top: 4px; width: 68px; height: 68px; border-radius: 50%; background: repeating-radial-gradient(circle, var(--vinyl-1) 0 2px, var(--vinyl-2) 2px 4px); box-shadow: 0 0 0 1px rgb(var(--line-rgb) / 0.3), 0 0 12px rgb(var(--halo-rgb) / 0.4); }
  .lbl { position: absolute; left: 24px; top: 24px; width: 20px; height: 20px; border-radius: 50%; }
  .sq { position: absolute; left: 0; top: 0; width: 76px; height: 76px; border-radius: 14px; border: 1px solid rgb(var(--ink-rgb) / 0.6); box-shadow: 0 6px 18px rgb(var(--shadow-rgb) / 0.35), 0 0 12px rgb(var(--halo-rgb) / 0.5); }
  .big { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 17px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .sub2 { font-size: 11px; opacity: 0.65; }
  .fold { width: 36px; height: 36px; margin: -4px -4px 0 0; flex: none; display: flex; align-items: center; justify-content: center; color: inherit; }
  .pg { margin-top: 2px; }
  .ctl { margin-top: auto; }
}
</style>
