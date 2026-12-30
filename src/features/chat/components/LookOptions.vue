<script setup lang="ts">
// 一格一款：氣泡、頭像框或背景。氣泡和頭像框的第一格是自訂，背景最後一格是自己的圖。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { ChatBubble, Icon } from '@/ui'
import { useLookArt } from '../composables/useLookArt'
import { BACKDROPS, bubbleVars, BUBBLES, FRAMES, MINE, PHOTO, type ChatLook, type Side } from '../looks'
import type { Face } from './ChatFace.vue'
import ChatRow from './ChatRow.vue'
import LookUpload from './LookUpload.vue'

export type Kind = 'bubble' | 'frame' | 'backdrop'
type Picked = { id: string; release: () => void }
const look = defineModel<ChatLook>({ required: true })
const props = defineProps<{ kind: Kind; side: Side; face?: Face }>()
/** make：還沒有自訂，做一個新的（頭像框要先有圖）。 */
const emit = defineEmits<{ photo: [picked: Picked]; make: [picked?: Picked]; edit: [] }>()
const { t } = useI18n()
const art = useLookArt()
const ids = computed(() => ({ bubble: BUBBLES, frame: FRAMES, backdrop: BACKDROPS })[props.kind])
const current = computed(() => (props.kind === 'backdrop' ? look.value.backdrop : look.value[props.kind][props.side]))
const mine = computed(() => look.value.myBubble?.[props.side])
const url = computed(() => art?.value[props.side].bubble)
const made = computed(() => (props.kind === 'bubble' ? !!mine.value : !!look.value.myFrame?.[props.side]))
/** 格子裡的頭像大小固定，不跟著字體變。 */
const sampleOf = (id: string): ChatLook => ({ ...look.value, size: 2, frame: { me: id, him: id } })
const cells = computed(() => (props.kind !== 'backdrop' && made.value ? [MINE, ...ids.value] : ids.value))
const nameOf = (id: string): string => t(id === MINE ? 'chat.look.mine.title' : `chat.look.${props.kind}s.${id}`)

function pick(id: string): void {
  const { kind, side } = props
  look.value = kind === 'backdrop' ? { ...look.value, backdrop: id } : { ...look.value, [kind]: { ...look.value[kind], [side]: id } }
}
</script>

<template>
  <button v-if="current === MINE" type="button" class="edit" data-act="edit-mine" @click="emit('edit')">
    <Icon name="edit" :size="17" /><span>{{ t(`chat.look.mine.${kind}`) }}</span><Icon name="forward" :size="17" />
  </button>
  <div class="grid" role="radiogroup" :aria-label="t(`chat.look.tabs.${kind}`)" :data-kind="kind">
    <button v-if="kind === 'bubble' && !made" type="button" class="cell" data-act="make-mine" @click="emit('make')">
      <span class="show"><span class="blank pill"><Icon name="plus" :size="20" /></span></span><span class="name">{{ t('chat.look.mine.title') }}</span>
    </button>
    <LookUpload v-else-if="kind === 'frame' && !made" :edge="512" gif class="cell" data-act="make-mine" @pick="emit('make', $event)">
      <span class="show"><span class="blank round"><Icon name="plus" :size="20" /></span></span><span class="name">{{ t('chat.look.mine.title') }}</span>
    </LookUpload>
    <button v-for="id in cells" :key="id" type="button" role="radio" class="cell" :aria-checked="current === id" :data-choice="id" @click="pick(id)">
      <span class="show">
        <span
          v-if="kind === 'bubble'" class="mini" :data-bubble="id" :data-side="side" :data-art="id === MINE && url ? mine?.art : undefined"
          :data-corner="id === MINE ? mine?.corner : undefined" :style="id === MINE && mine ? bubbleVars({ ...mine, size: Math.min(mine.size, 40), edge: Math.min(mine.edge, 12) }, url) : undefined"
        ><ChatBubble :role="side === 'me' ? 'user' : 'char'">{{ t('chat.look.hi') }}</ChatBubble></span>
        <ChatRow v-else-if="kind === 'frame'" class="one" :side="side" :look="sampleOf(id)" :face="face" />
        <span v-else class="swatch" data-part="chat-backdrop" :data-state="id" />
      </span>
      <span class="name">{{ nameOf(id) }}</span>
    </button>
    <template v-if="kind === 'backdrop'">
      <button v-if="look.photoId" type="button" role="radio" class="cell" :aria-checked="current === PHOTO" :data-choice="PHOTO" @click="pick(PHOTO)">
        <span class="show"><span class="swatch blank"><Icon name="image" /></span></span><span class="name">{{ t('chat.look.photo') }}</span>
      </button>
      <LookUpload :edge="1600" class="cell" data-act="upload" @pick="emit('photo', $event)">
        <span class="show"><span class="swatch blank"><Icon name="plus" /></span></span><span class="name">{{ t(look.photoId ? 'chat.look.swap' : 'chat.look.upload') }}</span>
      </LookUpload>
    </template>
  </div>
</template>

<style scoped>
@layer features {
  .edit { width: 100%; min-height: 44px; margin-bottom: 8px; padding: 0 12px; display: flex; align-items: center; gap: 8px; border-radius: 12px; background: var(--hairline); font-size: 15px; }
  .edit span { flex: 1; text-align: start; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }
  /* 上傳的格子在 LookUpload 裡，要用 :deep 才選得到。 */
  .grid > :deep(.cell) { min-width: 0; padding: 4px 2px 8px; border: 1.5px solid transparent; border-radius: 16px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .cell[aria-checked='true'] { border-color: var(--accent); }
  .cell[aria-checked='true'] .name { color: var(--accent); }
  .grid > :deep(.cell:hover) { background: var(--hairline); }
  .show { width: 100%; height: 68px; display: grid; place-items: center; }
  .name { font-size: 13px; line-height: 1.3; }
  .mini :deep(.wrap) { max-width: none; white-space: nowrap; }
  .mini :deep([data-part='bubble']) { position: relative; padding: calc(7px - var(--bubble-line, 1px) + var(--bubble-pad, 0px)) calc(13px + var(--pad-right, 0px)) calc(7px - var(--bubble-line, 1px) + var(--bubble-pad, 0px)) calc(13px + var(--pad-left, 0px)); font-size: 14px; line-height: 1.5; margin-top: 8px; --far-left: 8px; --far-right: auto; }
  .one { --chat-face: 42px; pointer-events: none; }
  .one :deep(.say) { display: none; }
  .swatch { position: relative; overflow: hidden; width: 48px; height: 60px; border-radius: 12px; border: 1px solid var(--hairline); }
  .swatch.swatch[data-state='wallpaper'] { background: var(--pack-paper, var(--wallpaper)); }
  .blank { display: grid; place-items: center; border: 1px dashed var(--ghost-border); }
  .round { width: 46px; height: 46px; border-radius: 50%; }
  .pill { width: 56px; height: 36px; border-radius: 14px; }
}
</style>
