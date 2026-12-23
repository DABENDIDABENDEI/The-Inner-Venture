<script setup lang="ts">
// 平塗的小插圖：一個底色、一個主角，不用漸層。主角放中間，裁成正方形的格子也看得到。
import type { Scene } from '../logic/scenes'

defineProps<{ scene: Scene }>()
</script>

<template>
  <svg class="art" :data-scene="scene" viewBox="0 0 320 132" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <template v-if="scene === 'animal'"><path class="fig ears" d="M124 62l4-28 22 14h20l22-14 4 28Z" /><ellipse class="fig" cx="160" cy="74" rx="42" ry="33" /><path class="pen" d="M137 72q6 6 12 0M171 72q6 6 12 0M154 84q3 4 6 0 3 4 6 0" /><path class="line" d="M108 74l-11-2M108 84l-11 3M212 74l11-2M212 84l11 3" /></template>
    <template v-else-if="scene === 'drink'"><path class="line" d="M151 46q-6-8 0-16M167 46q-6-8 0-16" /><path class="fig" d="M130 58h54v26a22 22 0 0 1-22 22h-10a22 22 0 0 1-22-22Z" /><path class="line thick" d="M184 66h6a10 10 0 0 1 0 20h-8" /></template>
    <template v-else-if="scene === 'food'"><ellipse class="soft" cx="160" cy="102" rx="60" ry="8" /><path class="fig" d="M134 100l9-44h34l9 44Z" /><path class="top" d="M143 56h34l3 14q-7 7-13 1-7 8-14 0-7 5-13-1Z" /></template>
    <template v-else-if="scene === 'music'"><circle class="soft" cx="160" cy="66" r="42" /><circle class="line" cx="160" cy="66" r="29" /><circle class="fig" cx="160" cy="66" r="15" /></template>
    <template v-else-if="scene === 'rain'"><path class="fig" d="M116 72a44 44 0 0 1 88 0q-11-9-22 0-11-9-22 0-11-9-22 0-11-9-22 0Z" /><path class="line thick" d="M160 72v30a8 8 0 0 0 16 0" /><path class="line" d="M92 34v12M228 34v12M84 78v12M236 78v12" /></template>
    <template v-else-if="scene === 'night'"><path class="soft" d="M0 132v-26q80-28 160-8t160-10v44Z" /><path class="fig" d="M170 24a30 30 0 1 0 20 46 25 25 0 0 1-20-46Z" /></template>
    <template v-else-if="scene === 'sea'"><path class="fig" d="M132 78a28 28 0 0 1 56 0Z" /><path class="soft" d="M0 78h320v54H0Z" /><path class="line" d="M128 94h48M150 108h42" /></template>
    <template v-else-if="scene === 'sky'"><g class="whole"><circle class="fig" cx="196" cy="44" r="19" /><path class="cloud" d="M122 94a20 20 0 0 1 0-40 33 33 0 0 1 64-6 23 23 0 0 1 2 46Z" /></g></template>
    <template v-else-if="scene === 'plant'"><path class="line thick" d="M160 132V54" /><path class="fig" d="M160 94q-36-2-42-34 37 0 42 34ZM160 74q4-34 40-38-2 36-40 38Z" /></template>
    <template v-else-if="scene === 'window'"><path class="soft" d="M0 112h320v20H0Z" /><rect class="fig" x="124" y="20" width="72" height="92" rx="10" /><path class="pen thick" d="M160 24v84M128 62h64" /></template>
    <template v-else-if="scene === 'town'"><path class="soft" d="M92 132V62h38v70ZM190 132V74h38v58Z" /><path class="mid" d="M134 132V36h52v96Z" /><path class="fig" d="M145 50h11v11h-11ZM164 50h11v11h-11ZM145 73h11v11h-11Z" /></template>
    <template v-else-if="scene === 'note'"><rect class="cloud" x="128" y="22" width="64" height="88" rx="8" transform="rotate(-5 160 66)" /><path class="pen" d="M141 50l34-3M142 65l34-3M143 80l20-2" /></template>
    <template v-else><circle class="fig" cx="160" cy="54" r="22" /><path class="soft" d="M0 132v-18q56-46 116-24t84 10 120-24v56Z" /></template>
  </svg>
</template>

<style scoped>
@layer features {
  .art { --a: var(--paper-lilac-rgb); --b: var(--paper-lemon-rgb); display: block; width: 100%; height: 100%; background: linear-gradient(rgb(var(--a) / var(--tint-fill)) 0 100%), var(--under, transparent); }
  [data-scene='animal'], [data-scene='food'] { --a: var(--paper-rose-rgb); }
  [data-scene='sea'], [data-scene='plant'], [data-scene='hill'], [data-scene='drink'] { --a: var(--paper-mint-rgb); }
  [data-scene='plant'] { --b: var(--paper-mint-rgb); }
  [data-scene='rain'], [data-scene='drink'] { --b: var(--paper-rose-rgb); }
  [data-scene='window'], [data-scene='note'] { --a: var(--paper-lemon-rgb); --under: var(--lemon-under); }
  .fig { fill: rgb(var(--b)); }
  .soft { fill: rgb(var(--a) / 0.34); }
  .mid { fill: rgb(var(--a) / 0.6); }
  .ears { stroke: rgb(var(--b)); stroke-width: 6; stroke-linejoin: round; }
  .cloud { fill: rgb(var(--paper-base-rgb)); }
  .whole, .cloud[transform] { opacity: 0.88; }
  .top { fill: rgb(var(--a)); }
  .line, .pen { fill: none; stroke: rgb(var(--a) / 0.75); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .pen { stroke: rgb(var(--paper-ink-rgb) / 0.55); }
  .thick { stroke-width: 5; }
}
</style>
