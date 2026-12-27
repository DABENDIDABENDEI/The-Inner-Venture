<script setup lang="ts">
// 編輯自訂的氣泡或頭像框。上面的預覽會跟著變。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, RangeField, SegPick } from '@/ui'
import { ART_MODES, CORNERS, NEW_BUBBLE, NEW_FRAME, NO_FRAME, RANGES, type ChatLook, type MyBubble, type MyFrame, type Side } from '../looks'
import LookUpload from './LookUpload.vue'

const look = defineModel<ChatLook>({ required: true })
const props = defineProps<{ kind: 'bubble' | 'frame'; side: Side }>()
const emit = defineEmits<{ back: []; keep: [release: () => void] }>()
const { t } = useI18n()
const bubble = computed(() => (props.kind === 'bubble' ? look.value.myBubble?.[props.side] : undefined))
const frame = computed(() => (props.kind === 'frame' ? look.value.myFrame?.[props.side] : undefined))
const image = computed(() => (bubble.value ?? frame.value)?.imageId)
const COLORS = ['bg', 'text', 'line'] as const
const PLACES = ['scale', 'x', 'y'] as const
const modes = computed(() => ART_MODES.map((v) => ({ v, label: t(`chat.look.mine.${v}`) })))
const corners = computed(() => CORNERS.map((v) => ({ v, label: t(`chat.look.mine.corners.${v}`) })))
/** 整張底圖蓋住整個氣泡，底色和邊框看不到。 */
const full = computed(() => !!bubble.value?.imageId && bubble.value.art === 'full')
const colors = computed(() => (full.value ? COLORS.filter((c) => c === 'text') : COLORS))
const sliders = computed(() => (!bubble.value?.imageId ? [] : full.value ? (['slice', 'edge'] as const) : (['size'] as const)))

const setBubble = (part: Partial<MyBubble>): void => { look.value = { ...look.value, myBubble: { ...look.value.myBubble, [props.side]: { ...bubble.value!, ...part } } } }
const setFrame = (part: Partial<MyFrame>): void => { look.value = { ...look.value, myFrame: { ...look.value.myFrame, [props.side]: { ...frame.value!, ...part } } } }
function picked({ id, release }: { id: string; release: () => void }): void {
  emit('keep', release)
  if (bubble.value) setBubble({ imageId: id })
  else setFrame({ imageId: id })
}
function clear(): void {
  if (bubble.value) return setBubble({ imageId: undefined })
  look.value = { ...look.value, frame: { ...look.value.frame, [props.side]: NO_FRAME }, myFrame: { ...look.value.myFrame, [props.side]: undefined } }
  emit('back')
}
const reset = (): void => (bubble.value ? setBubble({ ...NEW_BUBBLE, imageId: bubble.value.imageId }) : setFrame(NEW_FRAME))
</script>

<template>
  <div class="mine" :data-set="`mine-${kind}`">
    <div class="head">
      <button type="button" class="plain" data-act="mine-back" @click="emit('back')"><Icon name="back" :size="18" />{{ t('chat.look.mine.back') }}</button>
      <span class="who">{{ t(`chat.look.side.${side}`) }}</span>
      <button type="button" class="plain" @click="reset">{{ t('chat.look.mine.reset') }}</button>
    </div>
    <div class="line">
      <LookUpload :edge="kind === 'frame' ? 512 : 768" :gif="kind === 'frame'" class="btn" data-act="mine-image" @pick="picked"><Icon name="image" :size="18" />{{ t(image ? 'chat.look.swap' : 'chat.look.upload') }}</LookUpload>
      <button v-if="image" type="button" class="btn" data-act="mine-clear" @click="clear"><Icon name="trash" :size="18" />{{ t('common.clearImage') }}</button>
    </div>
    <p v-if="kind === 'frame'" class="hint">{{ t('chat.look.mine.frameHint') }}</p>
    <template v-if="frame">
      <RangeField
        v-for="k in PLACES" :key="k" :model-value="frame[k]" :label="t(`chat.look.mine.${k}`)" :min="RANGES[k][0]" :max="RANGES[k][1]" unit="%" :data-field="k"
        @update:model-value="setFrame({ [k]: $event })"
      />
    </template>
    <template v-if="bubble">
      <SegPick v-if="image" block :model-value="bubble.art" :options="modes" :label="t('chat.look.mine.art')" @update:model-value="setBubble({ art: $event })" />
      <p v-if="full" class="hint">{{ t('chat.look.mine.fullHint') }}</p>
      <SegPick v-else-if="image" block :model-value="bubble.corner" :options="corners" :label="t('chat.look.mine.place')" @update:model-value="setBubble({ corner: $event })" />
      <RangeField
        v-for="k in sliders" :key="k" :model-value="bubble[k]" :label="t(`chat.look.mine.${k}`)" :min="RANGES[k][0]" :max="RANGES[k][1]" :unit="k === 'slice' ? '%' : ' px'" :data-field="k"
        @update:model-value="setBubble({ [k]: $event })"
      />
      <div class="colors">
        <label v-for="c in colors" :key="c" class="color">
          <input type="color" :value="bubble[c]" :data-field="c" @input="setBubble({ [c]: ($event.target as HTMLInputElement).value.toUpperCase() })"><span>{{ t(`chat.look.mine.${c}`) }}</span>
        </label>
      </div>
      <RangeField v-if="!full" :model-value="bubble.radius" :label="t('chat.look.mine.radius')" :min="RANGES.radius[0]" :max="RANGES.radius[1]" unit=" px" data-field="radius" @update:model-value="setBubble({ radius: $event })" />
    </template>
  </div>
</template>

<style scoped>
@layer features {
  .mine { display: flex; flex-direction: column; gap: 14px; padding: 0 4px 12px; }
  .mine :deep([data-part='range']) { font-size: 14px; }
  .mine :deep([data-part='range'] input) { height: 32px; touch-action: pan-y; }
  .mine :deep([data-part='segment'] button) { height: 36px; padding: 0 4px; font-size: 14px; }
  .head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; margin-bottom: -8px; }
  .head > :last-child { justify-self: end; }
  .who { font-size: 15px; }
  .plain { min-height: 44px; display: flex; align-items: center; gap: 4px; font-size: 14px; color: var(--accent); }
  .line { display: flex; gap: 10px; }
  .line > :deep(.btn) { flex: 1; min-width: 0; min-height: 44px; padding: 0 10px; display: flex; align-items: center; justify-content: center; gap: 6px; border: 1px solid var(--ghost-border); border-radius: 22px; font-size: 14px; }
  .hint { font-size: 13px; line-height: 1.5; color: var(--text-soft); }
  .colors { display: flex; gap: 10px; }
  .color { flex: 1; min-width: 0; min-height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 14px; cursor: pointer; }
  input[type='color'] { flex: none; width: 34px; height: 34px; padding: 0; border: 1px solid var(--ghost-border); border-radius: 50%; background: none; overflow: hidden; cursor: pointer; appearance: none; }
  input[type='color']::-webkit-color-swatch-wrapper { padding: 0; }
  input[type='color']::-webkit-color-swatch { border: 0; border-radius: 50%; }
  input[type='color']::-moz-color-swatch { border: 0; border-radius: 50%; }
}
</style>
