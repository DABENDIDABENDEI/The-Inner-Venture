<script setup lang="ts">
// 他和一個人的對話，右邊是他。收回的訊息可以點開看。和你的那段：輸入框裡是他沒送出的草稿，會重播他怎麼改的；和別人的：可以用他的身分發一句。
import { computed, nextTick, onMounted, ref, toRef, watch } from 'vue'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon, TypingDots, useSendKey } from '@/ui'
import { usePeek } from '../composables/usePeek'
import { useReplay } from '../composables/useReplay'
import type { ChatLine, ChatLog, Draft } from '../types'

const props = defineProps<{ log: ChatLog; draft?: Draft; ours: boolean }>()
const { t } = useI18n()
const { owner, find, send, secrets } = usePeek()
const { shown, done, play } = useReplay(toRef(props, 'draft'))
const body = ref<HTMLElement>()
const text = ref('')
const busy = ref(false)
const opened = ref<ChatLine[]>([])
const secret = computed(() => `chat:${props.log.id}`)
const isOpen = (l: ChatLine): boolean => opened.value.some((x) => x.text === l.text) || secrets.value.includes(secret.value)
function reveal(l: ChatLine): void {
  opened.value = [...opened.value, l]
  find(secret.value, t('his-phone.seen.recalled', { name: props.log.name, text: l.text }))
}
const bottom = async (): Promise<void> => { await nextTick(); body.value?.scrollTo({ top: body.value.scrollHeight }) }
onMounted(bottom)
watch(() => props.log.lines.length, bottom)
watch(done, (on) => { if (on && props.draft) find('draft', t('his-phone.seen.draft', { text: props.draft.text })) })
async function submit(): Promise<void> {
  const said = text.value.trim()
  if (!said || busy.value) return
  busy.value = true
  text.value = ''
  void bottom()
  if (!await send(props.log.id, said)) text.value = said
  busy.value = false
}
const onKeydown = useSendKey(() => { void submit() })
</script>

<template>
  <div class="thread">
    <header class="who"><AvatarBlob :seed="log.seed" :asset-id="log.avatarId" :size="38" shape="round" /><h1>{{ log.name }}</h1></header>
    <div ref="body" class="talk body">
      <template v-for="(l, i) in log.lines" :key="i">
        <button v-if="l.gone && !isOpen(l)" type="button" class="gone" data-act="recalled" @click="reveal(l)">{{ t('his-phone.chats.recalledBy', { name: owner?.name ?? '' }) }}</button>
        <p v-else class="line" :data-from="l.from" :data-gone="l.gone || undefined" :data-you="l.you || undefined"><span>{{ l.text }}</span><small v-if="l.gone || l.you">{{ t(l.gone ? 'his-phone.chats.recalled' : 'his-phone.chats.byYou') }}</small></p>
      </template>
      <p v-if="busy" class="line" data-from="them"><span><TypingDots :label="t('his-phone.chats.typing')" /></span></p>
    </div>
    <div v-if="ours" class="box" :data-empty="!draft || undefined">
      <p class="field" data-part="his-draft">{{ draft && shown }}<i v-if="draft" class="caret" /></p>
      <button v-if="draft && done" type="button" class="go" data-act="replay" :aria-label="t('his-phone.chats.replay')" @click="play"><Icon name="refresh" :size="19" /></button>
    </div>
    <p v-if="ours && draft && done" class="tip">{{ draft.old.length ? t('his-phone.chats.edited', { n: draft.old.length }) : t('his-phone.chats.unsent') }}</p>
    <form v-else-if="!ours && aiReady" class="box" @submit.prevent="submit">
      <textarea v-model="text" class="field" rows="1" :placeholder="t('his-phone.chats.as', { name: owner?.name ?? '' })" :aria-label="t('his-phone.chats.as', { name: owner?.name ?? '' })" @keydown="onKeydown" />
      <button type="submit" class="go" :disabled="!text.trim() || busy" :aria-label="t('his-phone.chats.send')"><Icon name="send" :size="19" /></button>
    </form>
  </div>
</template>

<style scoped>
@layer features {
  .thread { height: 100%; display: flex; flex-direction: column; }
  .who { flex: none; padding: 0 16px 10px; display: flex; flex-direction: column; align-items: center; gap: 4px; border-bottom: 1px solid rgb(var(--his-text-rgb) / 0.08); }
  .who :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  h1 { font-size: 13.5px; font-weight: 500; }
  .talk { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; padding: 16px 14px; display: flex; flex-direction: column; gap: 7px; }
  .line { max-width: 78%; align-self: flex-start; display: flex; flex-direction: column; gap: 3px; }
  .line span { padding: 9px 14px; font-size: 16px; line-height: 1.45; border-radius: 19px 19px 19px 6px; background: var(--his-bubble); box-shadow: 0 1px 2px rgb(var(--his-shade-rgb) / 0.08); overflow-wrap: anywhere; white-space: pre-wrap; }
  .line[data-from='him'] { align-self: flex-end; align-items: flex-end; }
  .line[data-from='him'] span { color: rgb(var(--his-ink-rgb)); background: var(--his-accent); border-radius: 19px 19px 6px 19px; }
  .line[data-gone] span { background: none; color: rgb(var(--his-text-rgb) / 0.75); box-shadow: inset 0 0 0 1.3px color-mix(in srgb, var(--his-accent) 55%, transparent); animation: reveal 0.5s ease-out; }
  .line small { padding-inline: 6px; font-size: 11.5px; color: rgb(var(--his-text-rgb) / 0.5); }
  .gone { align-self: center; min-height: 36px; padding: 0 14px; font-size: 13px; color: rgb(var(--his-text-rgb) / 0.55); }
  .box { flex: none; padding: 8px 12px 2px; display: flex; align-items: flex-end; gap: 8px; }
  .field { flex: 1; min-width: 0; min-height: 42px; max-height: 110px; padding: 10px 15px; border: 1px solid rgb(var(--his-text-rgb) / 0.14); border-radius: 21px; font: inherit; font-size: 16px; line-height: 20px; color: inherit; background: var(--his-card); outline: none; resize: none; overflow-wrap: anywhere; }
  textarea.field { field-sizing: content; }
  textarea.field::placeholder { color: rgb(var(--his-text-rgb) / 0.42); }
  .caret { display: inline-block; width: 2px; height: 18px; margin-inline-start: 1px; vertical-align: -3px; background: var(--his-accent); animation: blink 1.05s steps(1) infinite; }
  .go { width: 42px; height: 42px; flex: none; display: grid; place-items: center; border-radius: 50%; color: rgb(var(--his-ink-rgb)); background: var(--his-accent); }
  .go:disabled { opacity: 0.4; }
  .tip { flex: none; padding: 3px 28px 2px; font-size: 12.5px; color: rgb(var(--his-text-rgb) / 0.55); }
  @keyframes blink { 50% { opacity: 0; } }
  @keyframes reveal { from { opacity: 0; filter: blur(7px); } }
}
</style>
