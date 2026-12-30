<script setup lang="ts">
// 他的相簿：照片牆和「最近刪除」；點開是全黑的看圖畫面，可以左右翻。刪掉的那幾張寫著還剩幾天、為什麼刪。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'
import { usePeek } from '../composables/usePeek'
import { useWhen } from '../composables/useWhen'
import type { AlbumShot } from '../types'
import AppPage from './AppPage.vue'
import AskButton from './AskButton.vue'
import ShotPic from './ShotPic.vue'

const props = defineProps<{ data: AlbumShot[] }>()
const { t } = useI18n()
const when = useWhen()
const { item, open, saw, find } = usePeek()
const gone = ref(false)
const kept = computed(() => props.data.filter((s) => !s.gone))
const bin = computed(() => props.data.filter((s) => s.gone))
const shot = computed(() => props.data.find((s) => s.id === item.value))
const list = computed(() => (shot.value?.gone || (!shot.value && gone.value) ? bin.value : kept.value))
const titleOf = (s: AlbumShot): string => s.note || s.what || t('his-phone.fromYou')
function view(s: AlbumShot): void {
  if (s.gone && s.secret) find(`shot:${s.id}`, t('his-phone.seen.deleted', { what: s.what, why: s.secret }))
  else if (s.what) saw(t('his-phone.seen.shot', { what: s.what }))
  open(s.id)
}
function turn(step: number): void {
  const at = list.value.findIndex((s) => s.id === item.value)
  view(list.value[(at + step + list.value.length) % list.value.length])
}
let from = 0
const drop = (x: number): void => { if (Math.abs(x - from) > 46 && list.value.length > 1) turn(x < from ? 1 : -1) }
</script>

<template>
  <div v-if="shot" class="viewer" data-part="his-photo" data-swipeable>
    <div class="stage" @pointerdown="from = $event.clientX" @pointerup="drop($event.clientX)"><div :key="shot.id" class="big" :data-real="shot.assetId ? '' : undefined"><ShotPic :shot="shot" /></div></div>
    <div class="info">
      <p class="cap">{{ titleOf(shot) }}</p>
      <p v-if="shot.note && shot.what" class="what">{{ shot.what }}</p>
      <p v-if="shot.secret" class="why">{{ shot.secret }}</p>
      <p class="when">{{ when(shot.at) }}<span v-if="shot.gone">{{ t('his-phone.album.left', { n: shot.gone }) }}</span></p>
      <div class="acts">
        <button v-if="list.length > 1" type="button" class="round" :aria-label="t('his-phone.album.prev')" @click="turn(-1)"><Icon name="back" /></button>
        <AskButton v-if="shot.what" :title="titleOf(shot)" :note="shot.what" :text="t('his-phone.ask.photo', { what: shot.what, note: shot.note || t('his-phone.ai.none') })" />
        <button v-if="list.length > 1" type="button" class="round" :aria-label="t('his-phone.album.next')" @click="turn(1)"><Icon name="forward" /></button>
      </div>
    </div>
  </div>
  <AppPage v-else :title="t('his-phone.apps.album')" :sub="t('his-phone.count.shots', { n: list.length })">
    <div v-if="bin.length" class="tabs" role="group" :aria-label="t('his-phone.apps.album')">
      <button type="button" :aria-pressed="!gone" @click="gone = false">{{ t('his-phone.album.all') }}</button>
      <button type="button" :aria-pressed="gone" data-act="bin" @click="gone = true"><Icon name="trash" :size="15" />{{ t('his-phone.album.gone') }}</button>
    </div>
    <div v-if="list.length" class="grid" :data-bin="gone || undefined">
      <button v-for="s in list" :key="s.id" type="button" class="shot" :aria-label="titleOf(s)" @click="view(s)"><ShotPic :shot="s" /><span v-if="s.gone" class="left">{{ t('his-phone.album.days', { n: s.gone }) }}</span></button>
    </div>
    <p v-else class="none">{{ t('common.empty') }}</p>
  </AppPage>
</template>

<style scoped>
@layer features {
  .tabs { margin: 0 0 14px; padding: 3px; display: flex; border-radius: 13px; background: rgb(var(--his-text-rgb) / 0.07); }
  .tabs button { flex: 1; height: 38px; display: flex; align-items: center; justify-content: center; gap: 5px; border-radius: 10px; font-size: 14px; color: inherit; }
  .tabs button[aria-pressed='true'] { background: var(--his-card); font-weight: 600; box-shadow: 0 1px 4px rgb(var(--his-shade-rgb) / 0.14); }
  .grid { margin-inline: -18px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.5px; }
  .shot { position: relative; aspect-ratio: 1; padding: 0; overflow: hidden; }
  .grid:not([data-bin]) .shot:first-child { grid-area: span 2 / span 2; }
  .shot:active { opacity: 0.75; }
  .left { position: absolute; right: 7px; bottom: 5px; z-index: 1; font-size: 12px; color: rgb(var(--his-ink-rgb)); text-shadow: 0 1px 4px rgb(var(--his-shade-rgb) / 0.8); }
  .viewer { height: 100%; display: flex; flex-direction: column; color: rgb(var(--his-ink-rgb)); touch-action: pan-y; }
  .stage { flex: 1; min-height: 0; display: grid; place-items: center; cursor: grab; }
  .big { width: 100%; max-height: 100%; aspect-ratio: 1; overflow: hidden; animation: show 0.3s ease-out; }
  .big[data-real] :deep(.pic) { background-size: contain; background-repeat: no-repeat; background-color: transparent; }
  .info { flex: none; padding: 14px 20px 4px; display: flex; flex-direction: column; align-items: center; gap: 5px; text-align: center; }
  .cap { font-size: 18px; line-height: 1.5; }
  .what, .why { font-size: 14px; line-height: 1.6; opacity: 0.78; }
  .why { opacity: 1; padding: 9px 15px; border-radius: 14px; background: rgb(var(--his-ink-rgb) / 0.12); }
  .when { font-size: 12.5px; opacity: 0.6; display: flex; gap: 10px; }
  .acts { width: 100%; margin-top: 6px; display: flex; align-items: center; justify-content: center; gap: 14px; }
  .acts :deep(.ask) { color: inherit; background: rgb(var(--his-ink-rgb) / 0.16); }
  .round { width: 44px; height: 44px; flex: none; display: grid; place-items: center; border-radius: 50%; color: inherit; }
  .none { padding: 60px 0; text-align: center; font-size: 15px; color: rgb(var(--his-text-rgb) / 0.55); }
  @keyframes show { from { opacity: 0; transform: scale(0.94); } }
}
</style>
