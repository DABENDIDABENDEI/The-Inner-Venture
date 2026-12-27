<script setup lang="ts">
// 猜詞：他出題（提示＋多一點提示），你輸入答案；答對進下一關。
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useI18n } from '@/core/i18n'
import { loadRepo } from '@/core/feature'
import { AppScreen, AvatarBlob, ChatBubble, GlassButton, GlassCard, LoadingState } from '@/ui'
import type { GamesRepo } from '../data/repo'
import type { GuessLevel } from '../types'
import { isCorrect, revealSlots } from '../logic/guess'

const { t } = useI18n()
const level = shallowRef<GuessLevel>()
const input = ref('')
const tries = ref(0)
const showExtra = ref(false)
const result = ref<'idle' | 'wrong' | 'right'>('idle')
const slots = computed(() => (level.value ? revealSlots(result.value === 'right' ? level.value.answer : input.value, level.value.answer) : []))
const repo = (): Promise<GamesRepo> => loadRepo<GamesRepo>('games')

async function load(no?: number): Promise<void> {
  const r = await repo()
  level.value = await r.guessLevel(no ?? (await r.progress()).level)
  input.value = ''
  tries.value = 0
  showExtra.value = false
  result.value = 'idle'
}
async function check(): Promise<void> {
  if (!level.value || !input.value.trim()) return
  tries.value += 1
  if (isCorrect(input.value, level.value.answer)) {
    result.value = 'right'
    await (await repo()).finishGuess(level.value.no)
  } else {
    result.value = 'wrong'
    if (tries.value >= 2) showExtra.value = true
  }
}
onMounted(() => load())
</script>

<template>
  <AppScreen screen="games-guess" feature="games" :title="t('games.list.guess.name')" back-to="/app/games/home">
    <LoadingState v-if="!level" />
    <div v-else class="col">
      <div class="lv">{{ t('games.guess.level', { n: level.no }) }}</div>
      <div class="from"><AvatarBlob :seed="3" :size="40" shape="round" /><span>{{ t('games.guess.from') }}</span></div>
      <ChatBubble role="char">{{ level.hint }}</ChatBubble>
      <ChatBubble v-if="showExtra" role="char">{{ level.extra }}</ChatBubble>
      <GlassCard radius="card" pad="20px" class="board">
        <div class="slots" aria-hidden="true"><span v-for="(s, i) in slots" :key="i" class="slot" :data-state="s ? 'hit' : 'empty'">{{ s ?? '' }}</span></div>
        <p v-if="result === 'right'" class="serif ok">{{ t('games.guess.right') }}</p>
        <p v-else-if="result === 'wrong'" class="no">{{ t('games.guess.wrong') }}</p>
        <form v-if="result !== 'right'" class="form" @submit.prevent="check">
          <input v-model="input" class="in" :placeholder="t('games.guess.placeholder')" :aria-label="t('games.guess.placeholder')" enterkeyhint="done">
          <GlassButton type="submit" :disabled="!input.trim()">{{ t('games.guess.check') }}</GlassButton>
        </form>
        <div class="row">
          <GlassButton v-if="result === 'right'" block @click="load(level.no + 1)">{{ t('games.guess.next') }}</GlassButton>
          <GlassButton v-else-if="!showExtra" variant="ghost" size="sm" @click="showExtra = true">{{ t('games.guess.askHint') }}</GlassButton>
        </div>
      </GlassCard>
    </div>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .col { display: flex; flex-direction: column; gap: 10px; }
  .lv { font-size: 11px; letter-spacing: 3px; opacity: 0.75; }
  .from { display: flex; align-items: center; gap: 10px; font-size: 12px; opacity: 0.85; }
  .board { margin-top: 8px; display: flex; flex-direction: column; align-items: center; gap: 14px; }
  .slots { display: flex; gap: 10px; }
  .slot { width: 52px; height: 52px; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 24px; border: 1px solid var(--field-border, var(--glass-border)); background: var(--ghost-bg); }
  .slot[data-state='hit'] { background: var(--accent-soft); box-shadow: 0 0 14px var(--accent-soft); }
  .ok { font-size: 20px; }
  .no { font-size: 12px; opacity: 0.8; }
  .form { width: 100%; display: flex; gap: 8px; }
  .in { flex: 1; min-width: 0; height: 40px; padding: 0 16px; border-radius: 20px; border: 1px solid var(--field-border, var(--glass-border)); background: var(--ghost-bg); color: inherit; font: inherit; font-size: 15px; outline: none; }
  .in:focus-visible { border-color: var(--accent); }
  .row { width: 100%; display: flex; justify-content: center; }
}
</style>
