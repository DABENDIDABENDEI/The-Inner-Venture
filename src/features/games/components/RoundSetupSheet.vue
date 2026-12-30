<script setup lang="ts">
// 開新的一局（猜詞、你畫我猜、二十問、真心話）：和誰玩、誰出題、題目從哪裡來，並說明會用多少 API。
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import { aiReady } from '@/core/ai'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { companionFor, type CharacterSummary } from '@/core/identity'
import { AvatarBlob, BottomSheet, CompanionSheet, GlassButton, Icon, SegPick } from '@/ui'
import { keepChoice, lastChoice, type RoundChoice } from '../logic/round'
import type { RoundSetup, WordId } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ game: WordId; replacing: boolean }>()
const emit = defineEmits<{ start: [setup: RoundSetup] }>()
const { t } = useI18n()
const him = shallowRef<CharacterSummary>()
const picking = ref(false)
const form = reactive<RoundChoice>(lastChoice(props.game))
const meet = async (): Promise<void> => { him.value = await companionFor('games').catch(() => undefined) }
watch(open, (on) => { if (on) void meet() }, { immediate: true })
const HOST: Partial<Record<WordId, string>> = { draw: 'hostDraw', twenty: 'hostTwenty', truth: 'hostTruth' }
const hostLabel = computed(() => (HOST[props.game] ? t(`games.setup.${HOST[props.game]}`) : ''))
const hosts = computed(() => (['me', 'them'] as const).map((v) => ({ v, label: t(`games.setup.hosts.${v}`) })))
const sourced = computed(() => (props.game === 'guess' || props.game === 'truth' ? props.game : undefined))
const sources = computed(() => (['local', 'api'] as const).map((v) => ({ v, label: t(`games.setup.sources.${sourced.value}.${v}`) })))
/** 沒有 API、沒有角色時，只有內建題庫的猜詞能玩。 */
const canAsk = computed(() => aiReady.value && !!him.value)
const source = computed(() => (canAsk.value ? form.source : 'local'))
const playable = computed(() => canAsk.value || props.game === 'guess')
const cost = computed(() => {
  if (props.game === 'guess') return source.value === 'api' ? 'guessApi' : 'guessLocal'
  if (props.game === 'truth') return source.value === 'api' ? 'truthApi' : 'truthLocal'
  return `${props.game}${form.host === 'me' ? 'Me' : 'Them'}`
})
function start(): void {
  keepChoice(props.game, { ...form })
  open.value = false
  emit('start', { game: props.game, characterId: him.value?.id ?? '', name: him.value?.name ?? t('games.computer'), host: props.game === 'guess' ? 'them' : form.host, source: source.value })
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('games.round.new')">
    <div class="form" data-part="round-setup">
      <button type="button" class="him" :aria-label="`${t('games.setup.partner')}：${him?.name ?? t('games.computer')}`" @click="picking = true">
        <AvatarBlob :seed="him?.seed ?? 0" :asset-id="him?.avatarId" :size="44" shape="round" />
        <span class="txt"><small>{{ t('games.setup.partner') }}</small><span class="name">{{ him?.name ?? t('games.computer') }}</span></span>
        <span class="more">{{ t('games.setup.change') }}<Icon name="forward" :size="14" /></span>
      </button>
      <template v-if="playable">
        <div v-if="hostLabel" class="set"><span class="label">{{ hostLabel }}</span><SegPick v-model="form.host" block :options="hosts" :label="hostLabel" /></div>
        <div v-if="sourced && canAsk" class="set">
          <span class="label">{{ t(sourced === 'guess' ? 'games.setup.sourceGuess' : 'games.setup.sourceTruth') }}</span>
          <SegPick v-model="form.source" block :options="sources" :label="t(sourced === 'guess' ? 'games.setup.sourceGuess' : 'games.setup.sourceTruth')" />
        </div>
        <p class="hint" data-part="round-cost">{{ t(`games.setup.cost.${cost}`) }}</p>
      </template>
      <p v-if="!aiReady" class="hint">{{ t(playable ? 'games.setup.noApiRound' : 'games.round.noApi') }} <RouterLink to="/settings/api">{{ t('games.setup.toApi') }}</RouterLink></p>
      <p v-else-if="!him" class="hint">{{ t('games.round.noCard') }} <RouterLink v-if="isUsable('character')" :to="featureRoute('character', 'edit')">{{ t('games.round.addCard') }}</RouterLink></p>
      <p v-if="replacing" class="hint warn">{{ t('games.setup.replace') }}</p>
      <GlassButton block size="lg" data-act="start" :disabled="!playable" @click="start">{{ t('games.setup.start') }}</GlassButton>
    </div>
  </BottomSheet>
  <CompanionSheet v-model:open="picking" place="games" :title="t('games.setup.partner')" :current="him?.id" @pick="meet" />
</template>

<style scoped>
@layer features {
  .form { display: flex; flex-direction: column; gap: 18px; padding-bottom: 8px; }
  .him { display: flex; align-items: center; gap: 12px; min-height: 52px; text-align: start; }
  .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .txt small { font-size: 12px; color: var(--text-soft); }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 16px; }
  .more { display: inline-flex; align-items: center; gap: 2px; font-size: 13px; color: var(--text-soft); }
  .set { display: flex; flex-direction: column; gap: 8px; }
  .set :deep([data-part=segment] button) { height: 38px; font-size: 13px; }
  .label { font-size: 14px; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .hint a { color: inherit; }
  .warn { color: var(--danger); }
}
</style>
