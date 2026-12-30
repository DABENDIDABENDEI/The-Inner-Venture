<script setup lang="ts">
// 看一封信：沒拆的先拆開；還在路上的只看得到信封；自己寄給角色的隨時可以看。
import { computed, onBeforeUnmount, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { aiReady } from '@/core/ai'
import { featureRoute, isUsable, loadRepo, type ShareCard } from '@/core/feature'
import { formatDateTime, useI18n } from '@/core/i18n'
import { penOf, plainText } from '@/core/paper'
import { hush, say, speaking, unlockVoice, VoiceError, voiceReady } from '@/core/voice'
import { AppScreen, AsyncBlock, GlassButton, Icon, ModalDialog, PaperSheet, PaperText, showToast, useBack } from '@/ui'
import EnvelopeArt from '../components/EnvelopeArt.vue'
import OpenScene from '../components/OpenScene.vue'
import { useLetters } from '../composables/useLetters'
import { cardOf, failed, lettersRepo, reply, writing } from '../logic/post'
import { leftOf } from '../logic/when'

const { t } = useI18n()
const router = useRouter()
const back = useBack(() => '/app/letters/home')
const id = String(useRoute().query.id ?? '')
const { letters, cards, people, loading, error, reload } = useLetters()
const letter = computed(() => letters.value.find((x) => x.id === id))
const names = computed(() => (letter.value ? people(letter.value) : { from: '', to: '' }))
const mine = computed(() => letter.value?.to !== 'me')
const stage = computed(() => (!letter.value ? '' : mine.value || letter.value.openedAt ? 'read' : letter.value.delivered ? 'sealed' : 'way'))
const him = computed(() => (letter.value ? [letter.value.from, letter.value.to].find((x) => x !== 'me') : undefined))
const alive = computed(() => cards.value.some((c) => c.id === him.value))
const answer = computed(() => letters.value.find((x) => x.replyTo === id))
const now = ref(Date.now())
const clock = setInterval(() => { now.value = Date.now() }, 15_000)
onUnmounted(() => clearInterval(clock))
const left = computed(() => { const { unit, n } = leftOf(letter.value?.arriveAt ?? 0, now.value); return t(`letters.left.${unit}`, { n }) })
const when = computed(() => (letter.value ? formatDateTime(new Date(letter.value.arriveAt)) : ''))
const status = computed(() => (!letter.value?.delivered ? `${left.value} · ${when.value}` : !letter.value.replyAt ? t(answer.value ? 'letters.answered' : 'letters.arrived', { time: when.value }) : writing[letter.value.to] ? t('letters.replying', { name: names.value.to }) : t('letters.read', { name: names.value.to })))
const removing = ref(false)

const opened = async (): Promise<void> => { await (await lettersRepo()).update(id, { openedAt: Date.now() }) }
async function read(): Promise<void> {
  const key = `letter-${id}`
  if (speaking.value === key) return hush()
  unlockVoice()
  try { await say(plainText(letter.value!.body), { who: letter.value!.from, id: key }) } catch (err) { showToast(t(`common.voice.${err instanceof VoiceError ? err.code : 'play'}`), 'error') }
}
onBeforeUnmount(() => { if (speaking.value === `letter-${id}`) hush() })
async function talk(): Promise<void> {
  try {
    const chat = await loadRepo<{ shareTo(id: string, card: ShareCard): Promise<string> }>('chat')
    await router.push(featureRoute('chat', 'room', { id: await chat.shareTo(him.value!, cardOf(letter.value!, names.value.from, true)), ask: '1' }))
  } catch { showToast(t('common.error'), 'error') }
}
async function remove(): Promise<void> {
  try { await (await lettersRepo()).remove(id); await back(id) } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <AppScreen screen="letters-letter" feature="letters" :title="stage === 'read' ? letter?.title || t('letters.untitled') : t('letters.name')" back-to="/app/letters/home">
    <template #end><GlassButton v-if="letter" variant="round" :aria-label="t('common.delete')" @click="removing = true"><Icon name="trash" :size="20" /></GlassButton></template>
    <AsyncBlock :loading="loading" :error="error" :empty="!letter" @retry="reload">
      <div v-if="letter && stage !== 'read'" class="wait">
        <OpenScene v-if="stage === 'sealed'" :letter="letter" v-bind="names" @done="opened" />
        <template v-else>
          <EnvelopeArt class="alone" v-bind="names" :writer="letter.from" :envelope="letter.envelope" :stamp="letter.stamp" :at="letter.writtenAt" />
          <p role="status"><b>{{ left }}</b>{{ when }}</p>
        </template>
      </div>
      <template v-else-if="letter">
        <p v-if="mine" class="status" role="status">{{ status }}</p>
        <PaperSheet class="paper" :sheet="letter.sheet" :pen="penOf(letter.from)"><PaperText :text="letter.body" :paper="letter.sheet.paper" /><p class="date">{{ formatDateTime(new Date(letter.writtenAt)) }}</p></PaperSheet>
      </template>
    </AsyncBlock>
    <template v-if="letter && stage === 'read'" #bottom>
      <div class="tools">
        <button v-if="!mine && letter.from !== 'me' && voiceReady()" type="button" data-act="read" @click="read"><Icon :name="speaking === `letter-${id}` ? 'pause' : 'volume'" :size="20" />{{ t(speaking === `letter-${id}` ? 'letters.tools.stop' : 'letters.tools.read') }}</button>
        <button v-if="alive && isUsable('chat')" type="button" data-act="talk" @click="talk"><Icon name="chat" :size="20" />{{ t('letters.tools.talk') }}</button>
        <RouterLink v-if="!mine && alive" data-act="reply" :to="featureRoute('letters', 'write', { with: letter.from, reply: id })"><Icon name="edit" :size="20" />{{ t('letters.tools.reply') }}</RouterLink>
        <button v-if="mine && alive && letter.replyAt && aiReady" type="button" data-act="now" :disabled="writing[letter.to]" @click="reply(id, true)"><Icon name="mail" :size="20" />{{ t(failed[id] ? 'letters.tools.again' : 'letters.tools.now') }}</button>
        <RouterLink v-if="answer" data-act="answer" :to="featureRoute('letters', 'letter', { id: answer.id })"><Icon name="mail" :size="20" />{{ t('letters.tools.answer') }}</RouterLink>
      </div>
    </template>
    <ModalDialog v-model:open="removing" :title="t('letters.remove')" danger @confirm="remove" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .wait { min-height: 100%; display: grid; align-content: center; justify-items: center; gap: 30px; padding: 90px 4px 40px; }
  .alone { width: min(82cqw, 400px); }
  .wait p { margin: 0; display: grid; gap: 6px; text-align: center; font-size: 13.5px; color: var(--text-soft); }
  .wait b { font-size: 20px; font-weight: 500; color: var(--text); }
  .status { margin: 4px 0 0; text-align: center; font-size: 13px; line-height: 1.6; color: var(--text-soft); }
  .paper { width: min(100%, 620px); min-height: 62%; margin: 14px auto 22px; animation: unfold 0.7s cubic-bezier(.2, .7, .2, 1); }
  .date { margin: var(--line) 0 0; text-align: end; font-size: 0.8em; opacity: 0.7; }
  .tools { display: flex; justify-content: center; gap: 8px; }
  .tools > * { min-width: 74px; min-height: 50px; padding: 4px 10px; display: grid; justify-items: center; align-content: center; gap: 4px; font-size: 12px; line-height: 1.2; color: inherit; text-decoration: none; border-radius: 14px; }
  .tools > *:active { background: var(--ghost-bg); }
  .tools > *:disabled { opacity: 0.45; }
  @keyframes unfold { from { opacity: 0; transform: translateY(60px) scaleY(0.7); } }
  @media (prefers-reduced-motion: reduce) { .paper { animation: none; } }
}
</style>
