<script setup lang="ts">
// 開新的一局：和誰下、難度、誰先走、角色會不會自己說話。選過的下次照舊。
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { companionFor, type CharacterSummary } from '@/core/identity'
import { AvatarBlob, BottomSheet, CompanionSheet, GlassButton, Icon, SegPick, ToggleSwitch } from '@/ui'
import type { BoardId } from '../logic/boards'
import { keepChoices, lastChoices, sideFor, type Choices } from '../logic/match'
import type { MatchSetup } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ game: BoardId; replacing: boolean }>()
const emit = defineEmits<{ start: [setup: MatchSetup] }>()
const { t } = useI18n()
const him = shallowRef<CharacterSummary>()
const picking = ref(false)
const form = reactive<Choices>(lastChoices())
const meet = async (): Promise<void> => { him.value = await companionFor('games').catch(() => undefined) }
watch(open, (on) => { if (on) void meet() }, { immediate: true })
const brains = computed(() => (['local', 'api'] as const).map((v) => ({ v, label: t(`games.setup.brains.${v}`) })))
const byApi = computed(() => aiReady.value && form.brain === 'api')
const levels = computed(() => (['easy', 'normal', 'hard'] as const).map((v) => ({ v, label: t(`games.setup.levels.${v}`) })))
const firsts = computed(() => (['me', 'them', 'random'] as const).map((v) => ({ v, label: t(`games.setup.firsts.${v}`) })))

function start(): void {
  keepChoices({ ...form })
  open.value = false
  emit('start', { game: props.game, characterId: him.value?.id ?? '', name: him.value?.name ?? t('games.computer'), level: form.level, brain: aiReady.value ? form.brain : 'local', mine: sideFor(form.first), speak: form.speak })
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('games.setup.title')">
    <div class="form" data-part="match-setup">
      <button type="button" class="him" :aria-label="`${t('games.setup.opponent')}：${him?.name ?? t('games.computer')}`" @click="picking = true">
        <AvatarBlob :seed="him?.seed ?? 0" :asset-id="him?.avatarId" :size="44" shape="round" />
        <span class="txt"><small>{{ t('games.setup.opponent') }}</small><span class="name">{{ him?.name ?? t('games.computer') }}</span></span>
        <span class="more">{{ t('games.setup.change') }}<Icon name="forward" :size="14" /></span>
      </button>
      <div v-if="aiReady" class="set">
        <span class="label">{{ t('games.setup.brain') }}</span><SegPick v-model="form.brain" block :options="brains" :label="t('games.setup.brain')" />
        <p v-if="byApi" class="hint">{{ t('games.setup.brainHint') }}</p>
      </div>
      <div v-if="!byApi" class="set"><span class="label">{{ t('games.setup.level') }}</span><SegPick v-model="form.level" block :options="levels" :label="t('games.setup.level')" /></div>
      <div class="set"><span class="label">{{ t('games.setup.first') }}</span><SegPick v-model="form.first" block :options="firsts" :label="t('games.setup.first')" /></div>
      <div v-if="aiReady" class="speak">
        <span class="txt"><span class="label">{{ t('games.setup.speak') }}</span><span class="hint">{{ t(byApi ? 'games.setup.speakWithMove' : 'games.setup.speakHint') }}</span></span>
        <ToggleSwitch v-model="form.speak" :label="t('games.setup.speak')" />
      </div>
      <p v-else class="hint">{{ t('games.setup.noApi') }} <RouterLink to="/settings/api">{{ t('games.setup.toApi') }}</RouterLink></p>
      <p v-if="replacing" class="hint warn">{{ t('games.setup.replace') }}</p>
      <GlassButton block size="lg" data-act="start" @click="start">{{ t('games.setup.start') }}</GlassButton>
    </div>
  </BottomSheet>
  <CompanionSheet v-model:open="picking" place="games" :title="t('games.setup.opponent')" :current="him?.id" @pick="meet" />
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
  .speak { display: flex; align-items: center; gap: 14px; }
  .hint { font-size: 12.5px; line-height: 1.6; color: var(--text-soft); }
  .hint a { color: inherit; }
  .warn { color: var(--danger); }
}
</style>
