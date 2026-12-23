<script setup lang="ts">
// 發動態的工具列：照片、便箋、心情、地點、附上。一次展開一項。
import { ref, shallowRef } from 'vue'
import { useI18n } from '@/core/i18n'
import type { ShareCard } from '@/core/feature'
import { shareSources } from '@/core/links'
import { GlassButton, Icon, TextField, showToast, type IconName } from '@/ui'
import { MAX_IMAGES, type Compose } from '../composables/useCompose'
import { MOOD_ICONS } from '../logic/moods'
import { MOODS, PAPERS } from '../types'
import CardChip from './CardChip.vue'
import SpacePhoto from './SpacePhoto.vue'

const props = defineProps<{ compose: Compose }>()
const { t } = useI18n()
type Tool = 'photo' | 'paper' | 'mood' | 'place' | 'card'
const TOOLS: { id: Tool; icon: IconName }[] = [{ id: 'photo', icon: 'photo' }, { id: 'paper', icon: 'palette' }, { id: 'mood', icon: 'sun' }, { id: 'place', icon: 'globe' }, { id: 'card', icon: 'link' }]
const tool = ref<Tool>()
const file = ref<HTMLInputElement>()
// 不能把動態附在動態裡。
const sources = shareSources().filter((s) => !s.key.startsWith('space/'))
const cards = shallowRef<ShareCard[]>([])
const draft = props.compose.draft
const used = (id: Tool): boolean => ({ photo: draft.images.length > 0, paper: !!draft.paper, mood: !!draft.mood, place: !!draft.place.trim(), card: !!draft.card })[id]

function open(id: Tool): void {
  tool.value = tool.value === id ? undefined : id
  cards.value = []
  if (id === 'photo' && !draft.images.length) file.value?.click()
}
async function onFiles(): Promise<void> {
  const list = [...(file.value?.files ?? [])]
  file.value!.value = ''
  tool.value = 'photo'
  await props.compose.addImages(list)
}
async function listCards(list: (typeof sources)[number]['list']): Promise<void> {
  try {
    cards.value = (await list({ chatId: '', charName: '' })).slice(0, 12)
    if (!cards.value.length) showToast(t('common.empty'))
  } catch { showToast(t('common.error'), 'error') }
}
function attach(card: ShareCard): void {
  draft.card = card
  cards.value = []
  tool.value = undefined
}
</script>

<template>
  <div class="tools">
    <input ref="file" type="file" multiple hidden accept="image/jpeg,image/png,image/webp" @change="onFiles">
    <div class="row" role="group" :aria-label="t('space.tools.label')">
      <button v-for="x in TOOLS" :key="x.id" type="button" class="tool" :aria-expanded="tool === x.id" :data-state="used(x.id) ? 'on' : undefined" @click="open(x.id)"><Icon :name="x.icon" :size="19" />{{ t(`space.tools.${x.id}`) }}</button>
    </div>
    <div v-if="draft.images.length" class="photos">
      <button v-for="(id, i) in draft.images" :key="id" type="button" class="photo" :aria-label="t('space.tools.dropPhoto', { n: i + 1 })" @click="draft.images.splice(i, 1)"><SpacePhoto :asset-id="id" /><span class="x"><Icon name="close" :size="12" /></span></button>
      <button v-if="draft.images.length < MAX_IMAGES" type="button" class="photo add" :aria-label="t('space.tools.photo')" @click="file?.click()"><Icon name="plus" /></button>
    </div>
    <div v-if="tool === 'paper'" class="opts">
      <button v-for="p in PAPERS" :key="p" type="button" class="swatch" :data-paper="p" :aria-pressed="draft.paper === p" :aria-label="t(`space.papers.${p}`)" @click="draft.paper = draft.paper === p ? undefined : p" />
      <span v-if="draft.images.length" class="note">{{ t('space.tools.paperHint') }}</span>
    </div>
    <div v-if="tool === 'mood'" class="opts">
      <button v-for="m in MOODS" :key="m" type="button" class="opt" :aria-pressed="draft.mood === m" @click="draft.mood = draft.mood === m ? undefined : m"><Icon :name="MOOD_ICONS[m]" :size="15" />{{ t(`space.moods.${m}`) }}</button>
    </div>
    <TextField v-if="tool === 'place'" v-model="draft.place" :label="t('space.tools.place')" :placeholder="t('space.tools.placePh')" />
    <template v-if="tool === 'card' && !draft.card">
      <div class="opts"><GlassButton v-for="s in sources" :key="s.key" variant="ghost" size="sm" @click="listCards(s.list)"><Icon :name="(s.icon as IconName)" :size="15" />{{ s.label }}</GlassButton></div>
      <div v-if="cards.length" class="cards"><button v-for="(c, i) in cards" :key="i" type="button" @click="attach(c)"><CardChip :card="c" still /></button></div>
    </template>
    <div v-if="draft.card" class="picked"><CardChip :card="draft.card" still /><GlassButton variant="ghost" size="sm" @click="draft.card = undefined">{{ t('space.tools.dropCard') }}</GlassButton></div>
  </div>
</template>

<style scoped>
@layer features {
  .tools { display: flex; flex-direction: column; gap: 12px; }
  .row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
  .tool { min-height: 58px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; border: 1px solid var(--row-border); border-radius: 16px; background: var(--row-bg); font-size: 11.5px; }
  .tool:hover, .tool[aria-expanded='true'] { border-color: currentColor; }
  .tool[data-state='on'] { color: var(--accent); }
  .photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(62px, 1fr)); gap: 6px; }
  .photo { position: relative; aspect-ratio: 1; }
  .add { display: grid; place-items: center; border: 1px dashed var(--ghost-border); border-radius: 14px; }
  .x { position: absolute; right: 4px; top: 4px; padding: 4px; border-radius: 50%; background: rgb(var(--well-rgb) / 0.6); }
  .opts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .opt { min-height: 36px; display: inline-flex; align-items: center; gap: 5px; padding: 0 12px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 12.5px; }
  .opt[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .swatch { --tint: var(--rose-rgb); width: 44px; height: 44px; border-radius: 14px; border: 1px solid var(--ghost-border); background: radial-gradient(circle at 20% 0%, rgb(var(--tint) / 0.85), rgb(var(--tint) / 0.3)); }
  .swatch[data-paper='lemon'] { --tint: var(--lemon-rgb); }
  .swatch[data-paper='mint'] { --tint: var(--mint-rgb); }
  .swatch[data-paper='lilac'] { --tint: var(--lilac-rgb); }
  .swatch[data-paper='night'] { --tint: var(--well-rgb); }
  .swatch[aria-pressed='true'] { outline: 2px solid var(--accent); outline-offset: 2px; }
  .note { font-size: 12px; opacity: 0.8; }
  .cards { display: flex; flex-direction: column; gap: 6px; }
  .picked { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px; }
}
</style>
