<script setup lang="ts">
// 迷你播放器：平常是一條，點一下展開成小卡（封面＋轉動的唱片、進度、控制）。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { Icon, useEscape } from '@/ui'
import IconBtn from './IconBtn.vue'
import ProgressBar from './ProgressBar.vue'
import PlayerControls from './PlayerControls.vue'
import { usePlayback } from '../composables/usePlayback'
import { coverOf } from '../logic/covers'
import { mss } from '../logic/text'

const { t } = useI18n()
const pb = usePlayback()
const open = ref(false)
useEscape(open)
const tr = pb.track
</script>

<template>
  <section v-if="tr" class="mini" :data-back-panel="open || undefined" :class="{ open }" :aria-label="t('music.mini.label')" data-part="mini-player">
    <div class="bar" :inert="open">
      <button type="button" class="info" :aria-label="t('music.mini.expand', { title: tr.title })" :aria-expanded="false" @click="open = true">
        <span class="dot" :style="{ background: coverOf(tr.cover) }" />
        <span class="txt"><span class="ttl">{{ tr.title }}</span><span class="sub">{{ tr.artist }} · {{ mss(pb.position.value) }} / {{ mss(tr.duration) }}</span></span>
      </button>
      <IconBtn :icon="pb.playing.value ? 'pause' : 'play'" :label="pb.playing.value ? t('music.pause') : t('music.play')" class="solid" @click="pb.toggle()" />
      <IconBtn icon="list" :label="t('music.queue')" />
    </div>
    <div class="full" :inert="!open">
      <div class="top">
        <RouterLink :to="featureRoute('music', 'player')" class="link" :aria-label="t('music.mini.openPlayer')">
          <span class="art">
            <span class="vinyl" :class="{ spin: pb.playing.value }"><span class="lbl" :style="{ background: coverOf(tr.cover) }" /></span>
            <span class="sq" :style="{ background: coverOf(tr.cover) }" />
          </span>
          <span class="txt"><span class="big">{{ tr.title }}</span><span class="sub">{{ tr.artist }}</span><span class="sub2">{{ t('music.inCollection', { name: pb.now.value?.collectionName ?? '' }) }}</span></span>
        </RouterLink>
        <button type="button" class="fold" :aria-label="t('music.mini.collapse')" :aria-expanded="true" @click="open = false"><Icon name="down" :size="20" /></button>
      </div>
      <ProgressBar class="pg" :progress="pb.progress.value" :position="pb.position.value" :duration="pb.duration.value" :label="t('music.progress')" @seek="pb.seek" />
      <PlayerControls
        class="ctl" :playing="pb.playing.value" :big="50" lead="fav" :faved="tr.faved" list
        @toggle="pb.toggle()" @prev="pb.prev()" @next="pb.next()" @fav="pb.toggleFav()"
      />
    </div>
  </section>
</template>

<style scoped>
@layer features {
  .mini {
    position: relative; overflow: hidden; height: 64px; border-radius: 32px; transition: height 0.42s cubic-bezier(0.2, 0.8, 0.2, 1), border-radius 0.42s ease;
    border: 1px solid var(--glass-border); background: var(--panel-bg); box-shadow: var(--glass-shadow);
    backdrop-filter: blur(24px) saturate(150%); -webkit-backdrop-filter: blur(24px) saturate(150%);
  }
  .mini.open { height: 212px; border-radius: 28px; }
  @container phone (max-height: 350px) { .mini.open { max-height: calc(100cqh - var(--safe-top) - var(--safe-bottom) - 72px); overflow-y: auto; } }
  .bar { position: absolute; inset: auto 0 0; height: 64px; padding: 0 8px 0 10px; display: flex; align-items: center; gap: 6px; transition: opacity 0.2s ease; }
  .open .bar { opacity: 0; pointer-events: none; }
  .info { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; gap: 12px; text-align: left; color: inherit; }
  .dot { width: 46px; height: 46px; flex: none; border-radius: 50%; border: 5px solid rgba(10, 14, 40, 0.85); box-shadow: 0 0 0 1px rgba(200, 215, 255, 0.5), 0 0 12px rgba(160, 185, 255, 0.6); }
  .txt { min-width: 0; display: flex; flex-direction: column; }
  .ttl { font-size: 14px; font-weight: var(--weight-regular); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: 11px; opacity: 0.75; }
  .solid :deep(svg) { fill: currentColor; }
  .full { position: absolute; inset: 0 0 auto; height: 212px; padding: 16px 16px 12px; display: flex; flex-direction: column; opacity: 0; transform: translateY(16px); pointer-events: none; transition: opacity 0.3s ease 0.08s, transform 0.42s cubic-bezier(0.2, 0.8, 0.2, 1); }
  .open .full { opacity: 1; transform: none; pointer-events: auto; }
  .top { display: flex; align-items: flex-start; gap: 6px; }
  .link { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; color: inherit; text-decoration: none; }
  .art { position: relative; width: 104px; height: 76px; flex: none; }
  .vinyl { position: absolute; left: 34px; top: 4px; width: 68px; height: 68px; border-radius: 50%; background: repeating-radial-gradient(circle, #0A0E28 0 2px, #151B3E 2px 4px); box-shadow: 0 0 0 1px rgba(200, 215, 255, 0.3), 0 0 12px rgba(160, 185, 255, 0.4); }
  .spin { animation: spin 8s linear infinite; }
  .lbl { position: absolute; left: 24px; top: 24px; width: 20px; height: 20px; border-radius: 50%; }
  .sq { position: absolute; left: 0; top: 0; width: 76px; height: 76px; border-radius: 14px; border: 1px solid rgba(232, 241, 242, 0.6); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35), 0 0 12px rgba(160, 185, 255, 0.5); }
  .big { font-size: 17px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  .sub2 { font-size: 11px; opacity: 0.65; }
  .fold { width: 36px; height: 36px; margin: -4px -4px 0 0; flex: none; display: flex; align-items: center; justify-content: center; color: inherit; }
  .pg { margin-top: 2px; }
  .ctl { margin-top: auto; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .spin { animation: none; } .mini, .full { transition: none; } }
}
</style>
