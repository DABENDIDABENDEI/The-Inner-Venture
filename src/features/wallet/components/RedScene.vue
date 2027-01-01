<script setup lang="ts">
// 拆紅包：按下封口，扣子彈開、蓋子往後翻，內頁從口袋裡滑出來。已經領過、看自己發的，直接是拆開的樣子。
import { computed, nextTick, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, GlassButton } from '@/ui'
import type { Face } from '../composables/useWallet'
import { canTake, yuan } from '../logic/deals'
import { answer } from '../logic/flow'
import { seenCents, stateOf } from '../logic/state'
import { titleOf } from '../logic/words'
import { wrapOf } from '../logic/wraps'
import { ALL, type Deal } from '../types'
import PageTop from './art/PageTop.vue'
import PouchPart from './art/PouchPart.vue'
import SealArt from './art/SealArt.vue'
import { BIG } from './art/shapes'
import TickMarks from './art/TickMarks.vue'
import SceneLayer from './SceneLayer.vue'
import SparkBurst from './SparkBurst.vue'
import StateTag from './StateTag.vue'
import TakerList from './TakerList.vue'
import WrapPatch from './WrapPatch.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ deal: Deal; now: number; faceOf: (id: string) => Face; inChat?: boolean }>()
const { t } = useI18n()
/** 扣子彈開要多久（毫秒）。 */
const POP = 420
const stage = ref<'shut' | 'pop' | 'open'>(canTake(props.deal, 'me') ? 'shut' : 'open')
/** 單獨給你的才能退回。 */
const asked = stage.value === 'shut' && props.deal.to !== ALL
/** 剛剛才拆的：有動畫和光點。 */
const fresh = ref(false)
const wrap = computed(() => wrapOf(props.deal))
const seal = computed(() => BIG[wrap.value].seal)
const from = computed(() => props.faceOf(props.deal.from))
const title = computed(() => titleOf(props.deal, (id) => props.faceOf(id).name))
const note = computed(() => props.deal.note || t('wallet.send.luckyNote'))
const amount = computed(() => seenCents(props.deal, props.now))
const got = computed(() => props.deal.takes.some((x) => x.who === 'me'))

const pack = ref<HTMLElement>()
/** 內頁從口袋裡滑出來：先讓版面變成拆開的樣子，再從原本的位置動過去，只移動不重排。 */
async function slideOut(): Promise<void> {
  // 扣子彈開時就關掉畫面的話，紅包已經收了，不用再動。
  if (!pack.value) return
  const top = (): number => pack.value!.querySelector('.pocket')!.getBoundingClientRect().top
  const before = top()
  stage.value = 'open'
  await nextTick()
  if (!pack.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const page = pack.value.querySelector<HTMLElement>('.rise')!
  const move = { duration: 720, easing: 'cubic-bezier(0.25, 1.2, 0.4, 1)' }
  pack.value.animate([{ translate: `0 ${before - top()}px` }, { translate: '0 0' }], move)
  page.animate([{ translate: `0 ${page.offsetHeight + 40}px` }, { translate: '0 0' }], move)
}
async function tap(): Promise<void> {
  if (stage.value !== 'shut') return
  stage.value = 'pop'
  await Promise.all([answer(props.deal.id, true), new Promise((ok) => { setTimeout(ok, POP) })])
  fresh.value = true
  await slideOut()
}
async function refuse(): Promise<void> {
  open.value = false
  await answer(props.deal.id, false)
}
</script>

<template>
  <SceneLayer v-model:open="open" :label="title">
    <div class="page">
      <div ref="pack" class="pack" data-part="pack" :data-stage="stage" :data-fresh="fresh || undefined" :data-wrap="wrap" data-tint="red" @click="tap">
        <PouchPart class="behind" :wrap="wrap" part="back" />
        <div class="slide"><div class="rise">
          <PageTop class="ears" :wrap="wrap" />
          <WrapPatch class="sheet" :wrap="wrap" tint="red" ground="page" :gap="8">
            <template v-if="stage === 'open'">
              <AvatarBlob class="face" :seed="from.seed" :asset-id="from.avatarId" :size="84" shape="round" />
              <h2>{{ title }}</h2>
              <p class="note"><TickMarks two /><span>{{ note }}</span><TickMarks two side="right" /></p>
              <p v-if="amount !== undefined" class="money" :data-long="amount > 999_999 || undefined"><span>{{ yuan(amount) }}</span><small>{{ t('wallet.unit') }}</small></p>
              <StateTag :state="stateOf(deal, now)" big class="tag" />
              <p v-if="got" class="line">{{ t('wallet.open.inWallet') }}</p>
              <TakerList v-if="deal.to === ALL" :deal="deal" :now="now" :face-of="faceOf" />
            </template>
          </WrapPatch>
        </div></div>
        <div class="pocket">
          <PouchPart :wrap="wrap" part="front" />
          <div class="flap">
            <PouchPart :wrap="wrap" part="flap" />
            <WrapPatch class="name" :wrap="wrap" tint="red" :gap="4"><AvatarBlob class="face" :seed="from.seed" :asset-id="from.avatarId" :size="54" shape="round" /><b>{{ title }}</b><span>{{ note }}</span></WrapPatch>
          </div>
          <component :is="stage === 'open' ? 'span' : 'button'" :type="stage === 'open' ? undefined : 'button'" class="knob" data-act="open-red" :aria-label="t('wallet.state.red.open')" :aria-hidden="stage === 'open' || undefined" :style="{ top: `${(seal.y / 210) * 100}%`, width: `${seal.size / 3}%` }"><svg viewBox="0 0 100 100"><SealArt :wrap="wrap" /></svg></component>
        </div>
      </div>
      <p v-if="stage !== 'open'" class="hint" :data-gone="stage !== 'shut' || undefined">{{ t('wallet.state.red.open') }}</p>
      <GlassButton v-if="asked && stage !== 'open'" variant="ghost" class="refuse" :data-gone="stage !== 'shut' || undefined" data-act="refuse" @click="refuse">{{ t('wallet.open.back') }}</GlassButton>
    </div>
    <SparkBurst v-if="fresh" />
  </SceneLayer>
</template>

<style scoped>
@layer features {
  /* 由後到前：影子和白邊、內頁、口袋、蓋子、封口。蓋子翻過去以後就在內頁後面。 */
  .page { width: 100%; display: grid; justify-items: center; }
  .pack { position: relative; isolation: isolate; width: min(100%, 304px, max(244px, 46cqh)); font-family: var(--font-round); font-weight: 700; text-shadow: none; }
  .behind { position: absolute; z-index: 0; bottom: 0; }
  /* 內頁：下緣剪在口袋後面，滑出來時才不會從底下露出來。 */
  .slide { position: relative; z-index: 2; padding-top: 40px; clip-path: inset(-90px -30px 0); }
  .rise { position: relative; margin-inline: 12px; }
  .ears { position: absolute; top: -34px; left: 0; }
  .sheet { --r: 110px; min-height: 76px; display: flex; flex-direction: column; align-items: center; padding: 22px 22px 136px; text-align: center; color: var(--w-text); }
  .face { flex: none; border: 0; box-shadow: 0 0 0 3px var(--w-line); }
  h2 { max-width: 100%; margin-top: 11px; font-size: 21px; font-weight: 700; line-height: 1.3; overflow-wrap: anywhere; }
  .note { max-width: 100%; display: flex; align-items: center; gap: 8px; margin-top: 3px; font-size: 16px; line-height: 1.45; }
  .note span { min-width: 0; overflow-wrap: anywhere; }
  .note svg { width: 20px; height: 20px; }
  .money { margin-top: 5px; color: var(--tint-act); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .money span { font-size: 58px; line-height: 1.15; }
  .money[data-long] span { font-size: 44px; }
  .money small { margin-inline-start: 6px; font-size: 25px; color: var(--w-text); }
  .tag { margin-top: 6px; }
  .line { margin-top: 7px; font-size: 14px; }

  .pocket { position: relative; z-index: 3; margin-top: -110px; }
  .flap { position: absolute; z-index: 1; inset: auto 0; top: 0; transform-origin: 50% 1.500%; translate: 0 -40.800%; transition: transform 460ms cubic-bezier(0.5, 0, 0.5, 1), opacity 160ms 300ms; }
  .name { position: absolute; top: 12%; left: 50%; width: 76%; translate: -50% 0; display: grid; justify-items: center; gap: 2px; padding: 6px 14px 11px; text-align: center; font-size: 14px; line-height: 1.4; }
  .name .face { margin-top: -38px; margin-bottom: 4px; }
  .name b { font-size: 17px; line-height: 1.3; }
  .name :is(b, span:last-child) { max-width: 100%; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .knob { position: absolute; z-index: 2; left: 50%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; }
  .knob svg { display: block; width: 100%; height: 100%; overflow: visible; }
  button.knob:active { scale: 0.92; }
  .hint { margin-top: 20px; font: 700 16px/1.4 var(--font-round); color: var(--scene-ink); }
  .refuse { margin-top: 14px; background: var(--scene-fill); border-color: var(--scene-line); color: var(--scene-ink); }
  [data-gone] { visibility: hidden; }
  /* 沒拆的時候上面要留位置給蓋子。 */
  [data-stage='shut'] .slide, [data-stage='pop'] .slide { height: 228px; }
  [data-stage='shut'] .rise, [data-stage='pop'] .rise { visibility: hidden; }
  [data-stage='pop'] .flap, [data-stage='open'] .flap { transform: perspective(900px) rotateX(150deg); opacity: 0; }

  .pack[data-wrap='star'] .sheet { --r: 34px; padding-top: 30px; }
  .pack[data-wrap='stamp'] .sheet, .pack[data-wrap='comic'] .sheet { --r: 6px; }
  .pack[data-wrap='night'] .sheet { --r: 126px; }
  @container scene (max-height: 640px) { .money span { font-size: 44px; } .sheet { padding: 16px 20px 112px; } .pocket { margin-top: -98px; } h2 { margin-top: 6px; font-size: 19px; } .sheet > .face { scale: 0.86; margin-block: -6px; } }
  @media (prefers-reduced-motion: no-preference) {
    [data-stage='shut'] { animation: rise 460ms cubic-bezier(0.2, 1.3, 0.4, 1); }
    [data-stage='shut'] .knob svg { animation: beat 1.800s ease-in-out infinite; }
    [data-stage='pop'] .knob { animation: pop 420ms cubic-bezier(0.3, 0, 0.4, 1); }
    [data-fresh] .money { animation: show 520ms 420ms cubic-bezier(0.2, 1.5, 0.4, 1) backwards; }
    [data-fresh] .tag { animation: show 420ms 640ms cubic-bezier(0.2, 1.6, 0.4, 1) backwards; }
    @keyframes rise { from { translate: 0 60px; scale: 0.86; opacity: 0; } }
    @keyframes beat { 50% { scale: 1.070; rotate: 5deg; } }
    @keyframes pop { 0% { scale: 1; } 22% { scale: 0.78 0.7; } 58% { scale: 1.320; rotate: 64deg; margin-top: -46px; } 100% { scale: 1; rotate: 72deg; margin-top: 0; } }
    @keyframes show { from { scale: 0.4; opacity: 0; } }
  }
}
</style>
