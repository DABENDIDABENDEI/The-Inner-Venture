<script setup lang="ts">
// 發動態最下面的工具列：照片、底色、心情、地點、附上。一次展開一項，選好的結果直接顯示在上面的動態裡。
import { ref, shallowRef } from 'vue'
import { useI18n } from '@/core/i18n'
import type { ShareCard } from '@/core/feature'
import { shareSources } from '@/core/links'
import { GlassButton, Icon, TextField, showToast, type IconName } from '@/ui'
import type { Compose } from '../composables/useCompose'
import { MOOD_ICONS } from '../logic/moods'
import { MOODS, PAPERS } from '../types'
import CardChip from './CardChip.vue'
import PaperBlock from './PaperBlock.vue'

const props = defineProps<{ compose: Compose }>()
const { t } = useI18n()
type Tool = 'photo' | 'paper' | 'mood' | 'place' | 'card'
const TOOLS: { id: Tool; icon: IconName }[] = [{ id: 'photo', icon: 'photo' }, { id: 'paper', icon: 'palette' }, { id: 'mood', icon: 'sun' }, { id: 'place', icon: 'globe' }, { id: 'card', icon: 'link' }]
const tool = ref<Tool>()
const file = ref<HTMLInputElement>()
// 不能把動態附在動態裡。
const sources = shareSources().filter((s) => !s.key.startsWith('space/') && s.key !== 'chat/invite')
const cards = shallowRef<ShareCard[]>([])
const draft = props.compose.draft
const used = (id: Tool): boolean => ({ photo: draft.images.length > 0, paper: !!draft.paper, mood: !!draft.mood, place: !!draft.place.trim(), card: !!draft.card })[id]

function open(id: Tool): void {
  tool.value = tool.value === id || id === 'photo' ? undefined : id
  cards.value = []
  if (id === 'photo') file.value?.click()
}
defineExpose({ pick: () => file.value?.click() })
async function onFiles(): Promise<void> {
  const list = [...(file.value?.files ?? [])]
  file.value!.value = ''
  await props.compose.addImages(list)
}
async function listCards(list: (typeof sources)[number]['list']): Promise<void> {
  try {
    cards.value = (await list({ chatId: '', charName: '', userName: '' })).slice(0, 12)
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
    <div v-if="tool === 'paper'" class="opts">
      <button v-for="p in PAPERS" :key="p" type="button" class="swatch" :aria-pressed="draft.paper === p" :aria-label="t(`space.papers.${p}`)" @click="draft.paper = draft.paper === p ? undefined : p"><PaperBlock :paper="p" size="tile" /></button>
      <span v-if="draft.images.length" class="note">{{ t('space.tools.paperHint') }}</span>
    </div>
    <div v-if="tool === 'mood'" class="opts">
      <button v-for="m in MOODS" :key="m" type="button" class="opt" :aria-pressed="draft.mood === m" @click="draft.mood = draft.mood === m ? undefined : m"><Icon :name="MOOD_ICONS[m]" :size="16" />{{ t(`space.moods.${m}`) }}</button>
    </div>
    <TextField v-if="tool === 'place'" v-model="draft.place" :label="t('space.tools.place')" :placeholder="t('space.tools.placePh')" />
    <template v-if="tool === 'card'">
      <div class="opts"><GlassButton v-for="s in sources" :key="s.key" variant="ghost" size="sm" @click="listCards(s.list)"><Icon :name="(s.icon as IconName)" :size="15" />{{ s.label }}</GlassButton></div>
      <div v-if="cards.length" class="cards"><button v-for="(c, i) in cards" :key="i" type="button" @click="attach(c)"><CardChip :card="c" still /></button></div>
    </template>
    <div class="row">
      <div class="icons" role="group" :aria-label="t('space.tools.label')">
        <button v-for="x in TOOLS" :key="x.id" type="button" class="tool" :aria-expanded="tool === x.id" :data-state="used(x.id) ? 'on' : undefined" @click="open(x.id)"><Icon :name="x.icon" :size="21" /><span>{{ t(`space.tools.${x.id}`) }}</span></button>
      </div>
      <slot />
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .tools { display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-inline: -6px 0; }
  .icons { flex: 1; min-width: 0; display: flex; justify-content: space-between; max-width: 260px; }
  .tool { min-width: 44px; height: 50px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; border-radius: 14px; font-size: 11px; opacity: 0.85; }
  .tool:hover, .tool[aria-expanded='true'] { background: rgb(var(--ink-rgb) / 0.1); opacity: 1; }
  .tool[data-state='on'] { color: var(--accent); opacity: 1; }
  .opts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .opt { min-height: 40px; display: inline-flex; align-items: center; gap: 6px; padding: 0 13px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 13.5px; }
  .opt[aria-pressed='true'] { background: var(--pill-bg); color: var(--pill-text); text-shadow: none; }
  .swatch { --tint-fill: 62%; width: 46px; height: 46px; border-radius: 50%; border: 1px solid var(--ghost-border); overflow: hidden; }
  .swatch[aria-pressed='true'] { outline: 2px solid var(--accent); outline-offset: 2px; }
  .note { font-size: 12.5px; opacity: 0.8; }
  .cards { max-height: 210px; display: flex; flex-direction: column; gap: 6px; overflow-y: auto; }
}
</style>
