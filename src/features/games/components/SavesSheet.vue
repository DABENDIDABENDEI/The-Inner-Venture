<script setup lang="ts">
// 存檔：這種遊戲每一局沒玩完的，點一個接著玩。進度自動存，不用自己按。
import { computed, ref, shallowRef, watch } from 'vue'
import { loadRepo } from '@/core/feature'
import { formatDateTime, useI18n } from '@/core/i18n'
import { listCharacters, type CharacterSummary } from '@/core/identity'
import { AvatarBlob, BottomSheet, EmptyState, GlassButton, Icon, ModalDialog } from '@/ui'
import { SAVES, type GamesRepo } from '../data/repo'
import { isMatch, turnOf } from '../logic/lines'
import type { GameId, Match, Round } from '../types'
import MiniBoard from './MiniBoard.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ game: GameId; /** 正在玩的那一局 */ current?: string }>()
const emit = defineEmits<{ pick: [id: string]; fresh: [] }>()
const { t } = useI18n()
const saves = shallowRef<(Match | Round)[]>([])
const cards = shallowRef<CharacterSummary[]>([])
const going = ref<Match | Round>()
const asking = ref(false)
const repo = (): Promise<GamesRepo> => loadRepo<GamesRepo>('games')
async function read(): Promise<void> {
  const r = await repo()
  const [matches, rounds, all] = await Promise.all([r.matches(), r.rounds(), listCharacters()])
  saves.value = [...matches, ...rounds].filter((x) => x.game === props.game && !x.end)
  cards.value = all
}
watch(open, (on) => { if (on) read().catch((err: unknown) => console.warn('[games] saves failed', err)) })
const rows = computed(() => saves.value.map((x) => {
  const card = cards.value.find((c) => c.id === x.characterId)
  const how = isMatch(x) ? [t('games.saves.step', { n: x.moves.length }), turnOf(x)] : [x.used ? t('games.saves.used', { n: x.used }) : t('games.round.idle')]
  return { x, name: card?.name ?? x.name, seed: card?.seed ?? 0, avatarId: card?.avatarId, how: how.join(' · '), at: formatDateTime(new Date(x.at)) }
}))
function pick(x: Match | Round): void {
  open.value = false
  if (x.id !== props.current) emit('pick', x.id)
}
async function drop(): Promise<void> {
  if (going.value) await (await repo()).drop(going.value.id)
  await read()
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('games.saves.title')">
    <p class="hint">{{ t('games.saves.hint', { n: SAVES }) }}</p>
    <EmptyState v-if="!rows.length" :text="t('games.saves.none')" />
    <ul v-else class="list" data-part="saves">
      <li v-for="r in rows" :key="r.x.id" :data-id="r.x.id" :data-current="r.x.id === current || undefined">
        <button type="button" class="go" @click="pick(r.x)">
          <span class="pic"><MiniBoard v-if="isMatch(r.x)" :game="r.x.game" :moves="r.x.moves" :flip="r.x.mine === -1" /><AvatarBlob class="face" :seed="r.seed" :asset-id="r.avatarId" :size="isMatch(r.x) ? 26 : 46" shape="round" /></span>
          <span class="text"><span class="name">{{ r.name }}</span><span class="sub">{{ r.how }}</span><span class="sub">{{ r.at }}</span></span>
          <span v-if="r.x.id === current" class="tag">{{ t('games.saves.current') }}</span>
        </button>
        <button v-if="r.x.id !== current" type="button" class="drop" :aria-label="t('games.saves.drop', { name: r.name })" @click="going = r.x; asking = true"><Icon name="trash" :size="18" /></button>
      </li>
    </ul>
    <template #actions><GlassButton block variant="ghost" @click="open = false; emit('fresh')">{{ t('games.board.new') }}</GlassButton></template>
  </BottomSheet>
  <ModalDialog v-model:open="asking" danger :title="t('games.saves.dropAsk')" :message="t('games.saves.dropHint')" :confirm-text="t('common.delete')" @confirm="drop" />
</template>

<style scoped>
@layer features {
  .hint { margin-bottom: 12px; font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .list { display: flex; flex-direction: column; gap: 10px; }
  li { display: flex; align-items: center; border: 1px solid var(--row-border); border-radius: 18px; background: var(--row-bg); }
  li[data-current] { border-color: var(--accent); }
  .go { flex: 1; min-width: 0; min-height: 76px; padding: 8px 4px 8px 12px; display: flex; align-items: center; gap: 14px; color: inherit; text-align: start; }
  .pic { position: relative; min-width: 62px; flex: none; display: grid; place-items: center; }
  .pic .mini + .face { position: absolute; right: -6px; bottom: -4px; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; }
  .sub { font-size: 12px; color: var(--text-soft); }
  .tag { flex: none; margin-inline-end: 12px; color: var(--accent); font-size: 12.5px; }
  .drop { width: 48px; height: 60px; flex: none; display: grid; place-items: center; color: var(--text-soft); }
}
</style>
