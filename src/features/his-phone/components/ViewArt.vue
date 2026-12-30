<script setup lang="ts">
// 一張風景：桌布鋪滿整個畫面，照片取中間一塊。顏色來自外層的 data-tone。
import { computed } from 'vue'
import type { View } from '../logic/wall'

const props = withDefaults(defineProps<{ view: View; photo?: boolean; seed?: number }>(), { seed: 0 })
/** 星星、雨滴的位置固定，不會每次重畫都跳。 */
const spots = (n: number, from: number, to: number, salt: number): { x: number; y: number; r: number }[] =>
  Array.from({ length: n }, (_, i) => ({ x: (i * 97 + salt * 31) % 390, y: from + ((i * 151 + salt * 57) % (to - from)), r: 0.7 + ((i * 7 + salt) % 5) * 0.32 }))
const stars = computed(() => spots(46, 30, 470, props.seed + 3))
const drops = computed(() => spots(58, 40, 800, props.seed + 9))
const lights = computed(() => spots(13, 330, 620, props.seed + 5))
const box = computed(() => (props.photo ? '0 250 390 390' : '0 0 390 844'))
const flip = computed(() => (props.photo && props.seed % 2 ? 'translate(390 0) scale(-1 1)' : undefined))
const FAR = [[0, 96, 150], [70, 64, 210], [128, 82, 120], [206, 58, 236], [258, 76, 160], [330, 70, 200]]
const NEAR = [[-10, 88, 250], [86, 74, 330], [170, 60, 210], [238, 92, 300], [334, 80, 236]]
const windows = NEAR.flatMap(([x, w, h], b) => Array.from({ length: 18 }, (_, i) => ({ x: x + 14 + (i % 3) * ((w - 28) / 2.6), y: 844 - h + 24 + Math.floor(i / 3) * 34, on: (i * 5 + b * 3) % 4 < 2 })))
</script>

<template>
  <svg class="view" :data-view="view" :viewBox="box" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g :transform="flip">
      <template v-if="view === 'night'">
        <circle v-for="(s, i) in stars" :key="i" class="glow" :cx="s.x" :cy="s.y" :r="s.r" :opacity="0.35 + (i % 5) * 0.13" />
        <g class="glow"><circle cx="288" cy="318" r="92" opacity="0.07" /><circle cx="288" cy="318" r="62" opacity="0.1" /><circle cx="288" cy="318" r="35" /></g>
        <path class="far" d="M0 560C60 520 120 540 180 510S310 470 390 520V844H0Z" /><path class="mid" d="M0 632C80 582 150 632 230 596S340 566 390 606V844H0Z" />
        <g class="near"><path d="M86 606l26-22 26 22v26H86Z" /><path d="M150 632l10-46 10 46Z" /></g><rect class="lamp" x="105" y="608" width="13" height="13" rx="1.5" />
        <path class="near" d="M0 724C90 684 170 714 250 694S350 664 390 684V844H0Z" />
      </template>
      <template v-else-if="view === 'sea'">
        <g class="glow"><circle cx="195" cy="512" r="150" opacity="0.1" /><circle cx="195" cy="512" r="98" opacity="0.14" /><circle cx="195" cy="512" r="50" /></g>
        <path class="far" d="M0 512V486C36 470 72 478 104 500l18 12Z" opacity="0.8" /><rect class="mid" y="512" width="390" height="332" opacity="0.72" />
        <g class="glow"><rect v-for="i in 9" :key="i" :x="195 - (62 - i * 4) + (i % 2) * 9" :y="512 + i * 15" :width="(62 - i * 4) * 2" height="3.4" rx="1.7" :opacity="0.75 - i * 0.065" /></g>
        <g class="line"><path v-for="i in 5" :key="i" :d="`M${(i * 83) % 300} ${548 + i * 30}q18-7 36 0t36 0`" /></g>
        <path class="near" d="M0 742C90 716 190 748 390 706V844H0Z" />
        <g v-if="!photo" class="near two"><circle cx="246" cy="694" r="6" /><path d="M239 730v-20a7 7 0 0 1 14 0v20Z" /><circle cx="264" cy="699" r="5.4" /><path d="M257.5 729v-15a6.5 6.5 0 0 1 13 0v15Z" /></g>
      </template>
      <template v-else-if="view === 'rain'">
        <path class="far" d="M0 470h54v-46h48v80h40v-120h58v96h52v-60h46v84h40v-50h52v390H0Z" opacity="0.75" />
        <circle v-for="(s, i) in lights" :key="'l' + i" :class="i % 3 ? 'lamp' : 'accent'" :cx="s.x" :cy="s.y" :r="13 + (i % 4) * 7" :opacity="0.2 + (i % 3) * 0.12" />
        <rect class="near" y="640" width="390" height="204" opacity="0.55" />
        <g class="glow"><g v-for="(s, i) in drops" :key="'d' + i" :opacity="0.24 + (i % 4) * 0.1"><rect v-if="i % 5 === 0" :x="s.x" :y="s.y - 46" width="1.3" height="46" rx="0.6" /><ellipse :cx="s.x + 0.6" :cy="s.y" :rx="1.6 + s.r" :ry="2.6 + s.r * 1.5" /></g></g>
      </template>
      <template v-else-if="view === 'town'">
        <circle class="glow" cx="104" cy="352" r="26" /><circle class="glow" cx="104" cy="352" r="58" opacity="0.1" />
        <rect v-for="[x, w, h] in FAR" :key="x" class="far" :x="x" :y="760 - h * 1.35" :width="w" height="700" />
        <rect class="mid" x="0" y="640" width="390" height="204" opacity="0.5" />
        <rect v-for="[x, w, h] in NEAR" :key="x" class="near" :x="x" :y="844 - h" :width="w" :height="h" />
        <rect v-for="(w, i) in windows" :key="i" :class="w.on ? 'lamp' : 'mid'" :x="w.x" :y="w.y" width="11" height="14" rx="1.5" :opacity="w.on ? 0.92 : 0.7" />
        <path class="line thin" d="M130 514v-44M283 544v-30" />
      </template>
      <template v-else-if="view === 'plant'">
        <g class="glow" opacity="0.13"><path d="M-20 120L300-20 390 40 60 700-20 640Z" /><path d="M150 844L390 260V560L280 844Z" /></g>
        <g class="far"><path d="M400 320C300 330 250 390 236 470 330 470 392 410 400 320Z" /><path d="M410 470C330 470 280 520 262 600 340 606 400 560 410 470Z" /></g>
        <g class="mid"><path d="M-14 420C96 420 156 480 172 578 66 578-10 520-14 420Z" /><path d="M-14 610C80 590 170 640 200 730 90 750 4 700-14 610Z" /></g>
        <g class="near"><path d="M404 610C300 610 230 670 212 780 320 786 400 720 404 610Z" /><path d="M-10 844C10 730 100 690 196 716 190 800 120 850 40 860Z" /></g>
        <g class="line"><path d="M-14 420C40 480 100 530 172 578M400 320C350 390 300 430 236 470M404 610C340 680 280 730 212 780M-10 844C50 790 120 750 196 716" /></g>
      </template>
      <template v-else-if="view === 'sky'">
        <g class="glow"><circle cx="286" cy="368" r="120" opacity="0.1" /><circle cx="286" cy="368" r="74" opacity="0.14" /><circle cx="286" cy="368" r="38" /></g>
        <g class="glow" opacity="0.5"><path d="M28 480a26 26 0 0 1 8-51 46 46 0 0 1 88-13 34 34 0 0 1 52 28 19 19 0 0 1-2 36Z" /></g>
        <g class="glow" opacity="0.8"><path d="M196 582a30 30 0 0 1 6-59 52 52 0 0 1 99-16 38 38 0 0 1 61 28 24 24 0 0 1 0 47Z" /></g>
        <g class="far" opacity="0.7"><path d="M-30 690a44 44 0 0 1 20-84 70 70 0 0 1 128-14 52 52 0 0 1 84 38 30 30 0 0 1-4 60Z" /></g>
        <path class="mid" d="M0 760C70 720 140 752 214 728S330 690 390 716V844H0Z" /><path class="line ink" d="M84 352q8-9 16 0 8-9 16 0M128 326q6-7 12 0 6-7 12 0" />
      </template>
      <template v-else-if="view === 'window'">
        <rect class="near" y="0" width="390" height="844" opacity="0.28" />
        <g class="glow" opacity="0.34"><path d="M92 268l92-22v128l-92 30ZM196 243l92-22v120l-92 30ZM92 416l92-30v128l-92 38ZM196 382l92-30v120l-92 38Z" /></g>
        <g class="mid" opacity="0.75"><path d="M300 652C296 560 320 500 356 440c12 60-2 150-40 212Z" /><path d="M296 652C280 600 250 560 206 546c6 50 34 92 78 110Z" /><path d="M308 652c14-52 50-86 96-96-6 52-40 88-84 98Z" /></g>
        <path class="near" d="M262 648h92l-12 96h-68Z" /><rect class="near" y="744" width="390" height="100" />
      </template>
      <template v-else>
        <g class="glow"><circle cx="120" cy="384" r="104" opacity="0.1" /><circle cx="120" cy="384" r="40" /></g>
        <path class="far" d="M0 520l74-70 62 48 78-104 88 112 88-56V844H0Z" opacity="0.55" /><path class="far" d="M0 588l92-64 88 56 96-78 114 74V844H0Z" />
        <path class="mid" d="M0 664c70-52 140-4 210-40s110-54 180-20V844H0Z" /><path class="near" d="M0 758c90-50 180-6 260-38s90-30 130-18V844H0Z" />
        <g v-if="!photo" class="near two"><circle cx="286" cy="676" r="6" /><path d="M279 716v-24a7 7 0 0 1 14 0v24Z" /><circle cx="304" cy="682" r="5.4" /><path d="M297.5 712v-15a6.5 6.5 0 0 1 13 0v15Z" /></g>
      </template>
    </g>
  </svg>
</template>

<style scoped>
@layer features {
  .view { display: block; width: 100%; height: 100%; background: linear-gradient(180deg, var(--his-sky-1) 0%, var(--his-sky-2) 46%, var(--his-sky-3) 78%); }
  .glow { fill: var(--his-glow); }
  .far { fill: var(--his-far); }
  .mid { fill: var(--his-mid); }
  .near { fill: var(--his-near); }
  .lamp { fill: var(--his-lamp); }
  .accent { fill: var(--his-accent); }
  .line { fill: none; stroke: var(--his-glow); stroke-width: 1.6; stroke-linecap: round; opacity: 0.35; }
  .line.ink { stroke: var(--his-near); opacity: 0.6; }
  .line.thin { stroke: var(--his-near); opacity: 1; }
}
</style>
