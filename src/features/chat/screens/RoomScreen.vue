<script setup lang="ts">
// 聊天室，照 QQ 的排法：每句話旁邊是頭像，隔一陣子才放一次時間，底部是輸入框加一排按鈕。氣泡、頭像框、背景、字體看裝扮。
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { aiReady } from '@/core/ai'
import type { ShareCard } from '@/core/feature'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { callMe } from '@/core/identity'
import { callMember } from '@/core/prompt'
import { withStamps } from '@/core/talk'
import { AppScreen, AsyncBlock, AvatarBlob, BlockedBar, ChatBubble, EmptyState, Icon, IdentitySheet, TypingDots } from '@/ui'
import ChatBackdrop from '../components/ChatBackdrop.vue'
import MemberSheet from '../components/MemberSheet.vue'
import MentionBar from '../components/MentionBar.vue'
import ChatRow from '../components/ChatRow.vue'
import DownButton from '../components/DownButton.vue'
import IdeaPanel from '../components/IdeaPanel.vue'
import IdeaSheet from '../components/IdeaSheet.vue'
import MessageItem from '../components/MessageItem.vue'
import MessageSheet from '../components/MessageSheet.vue'
import NowBar from '../components/NowBar.vue'
import PlusPanel from '../components/PlusPanel.vue'
import PlusSheet from '../components/PlusSheet.vue'
import QuoteBlock from '../components/QuoteBlock.vue'
import RoomComposer, { type Drawer } from '../components/RoomComposer.vue'
import RoomNotice from '../components/RoomNotice.vue'
import ShareSheet from '../components/ShareSheet.vue'
import StepList from '../components/StepList.vue'
import StickerHint from '../components/StickerHint.vue'
import StatusLine from '../components/StatusLine.vue'
import StatusSheet from '../components/StatusSheet.vue'
import { useChatLook } from '../composables/useChatLook'
import { provideLookArt } from '../composables/useLookArt'
import { useChatRoom } from '../composables/useChatRoom'
import { useMyFace } from '../composables/useMyFace'
import { usePeople } from '../composables/usePeople'
import { useDraft } from '../composables/useDraft'
import { useInvite } from '../composables/useInvite'
import { useIdeas } from '../composables/useIdeas'
import { useQuote } from '../composables/useQuote'
import { useStatusLine } from '../composables/useStatusLine'
import { useStickers } from '../composables/useStickers'
import { useMessageMenu } from '../composables/useMessageMenu'
import { useVoice } from '../composables/useVoice'
import { decide } from '../logic/agent'
import { isBlocked } from '../logic/block'
import { greetingsOf } from '../logic/cards'
import { drafted } from '../logic/speak'
import { lookVars } from '../looks'

const { t } = useI18n()
const router = useRouter()
const scroller = ref<HTMLElement | null>(null)
const room = useChatRoom(scroller)
const { id, contact, messages, start, end, away, toBottom, loading, error, writing, failure, reload, act, again, stop, settle } = room
const { me, choosing, become } = useMyFace(contact)
const look = useChatLook(id)
const { text: statusText, typing } = useStatusLine(contact, writing, () => callMe(me.value))
const statusOpen = ref(false)
provideLookArt(() => look.value)
const { quoting, shown: quoted, marked, jump, say: send, quote, drop } = useQuote({ scroller, ...room }, (who) => (who === 'me' ? callMe(me.value) : menu.nameOf(who)))
const voice = useVoice({ ...room, send })
const composer = ref<InstanceType<typeof RoomComposer>>()
const menu = useMessageMenu(room, { dial: voice.dial, quote: (m) => { quote(m); composer.value?.focus() } })
const { open: menuOpen, message: picked, isLast, isLastTurn } = menu
const draft = useDraft(id)
const { hinted, sticker } = useStickers(draft, send)
/** 輸入列下面展開的（回覆建議、表情或「＋」），和從「＋」選了要分享哪一種。 */
const drawer = ref<Drawer>('')
const source = ref('')
const { list: ideas, state: ideaState, refresh: newIdeas, fill } = useIdeas(room, drawer, draft)
const ideaOpen = ref(false)
const greetings = ref<string[]>([])
const words = computed(() => ({ today: t('chat.today'), yesterday: t('chat.yesterday') }))
const { group, speaker, nameOver, dress, picked: who, member, gone, open: memberOpen, poke, change, remove, shaking, hits, everyone, mention } = usePeople(room, draft)
const rows = computed(() => dress(withStamps(messages.value.slice(0, end.value), words.value, start.value)))
const title = computed(() => (group.value ? t('chat.group.titled', { name: contact.value!.name, n: contact.value!.members!.length }) : contact.value?.name ?? ''))
/** 已讀只寫在你最後那句下面。 */
const lastRead = computed(() => { const m = messages.value.filter((x) => x.from === 'me' && !x.event).at(-1); return m?.state === 'read' ? m.id : undefined })
/** Agent 模式有一步在等你同意。 */
const waiting = computed(() => writing.value?.bubbles.some((b) => b.steps?.some((s) => s.state === 'waiting')))
const blocked = computed(() => isBlocked(contact.value))
const infoRoute = computed(() => featureRoute('chat', group.value ? 'group' : 'settings', { id: id.value }))
const context = computed(() => ({ chatId: id.value, characterId: contact.value?.characterId, personaId: me.value?.id, charName: contact.value?.name ?? '', userName: callMe(me.value) }))
/** 這段對話裡的角色。被禁言的還在群裡，一樣收得到紅包。 */
const everybody = computed(() => contact.value?.members?.map((m) => ({ id: m.id, name: callMember(m), seed: m.seed, avatarId: m.avatarId })) ?? (contact.value?.characterId ? [{ ...contact.value, id: contact.value.characterId }] : []))
const respond = useInvite(room, context)
const swappable = computed(() => messages.value.length === 1 && messages.value[0].from === 'them' && greetings.value.length > 1)
watch(() => contact.value?.characterId, async (card) => { greetings.value = await greetingsOf(card).catch(() => []) })
// 裝扮比訊息晚讀到時，高度會變，再捲一次到底。
watch(look, settle)

async function submit(): Promise<void> {
  const text = draft.value.trim()
  if (!text) return
  draft.value = ''
  if (!await send({ text })) draft.value = text
}
function share(card: ShareCard): void {
  source.value = ''
  drawer.value = ''
  void send({ text: '', share: card })
}
function speak(): void {
  drawer.value = ''
  if (!writing.value) void again()
}
async function image({ id: imageId, release }: { id: string; release: () => void }): Promise<void> {
  await send({ text: '', imageId })
  release()
}
/** 還沒開始聊時，輪流換下一句開場白。 */
let turn = 0
function swap(): void {
  turn = (turn + 1) % greetings.value.length
  void act((r) => r.setGreeting(id.value, greetings.value[turn]))
}
</script>

<template>
  <AppScreen screen="chat-room" feature="chat" :title="title" :scroll="false" bleed help="" back-to="/app/chat/home" :style="look && lookVars(look)" :data-backdrop="look?.backdrop">
    <template v-if="statusText" #sub><StatusLine :text="statusText" :typing="typing" @open="group ? router.push(infoRoute) : statusOpen = true" /></template>
    <template #end>
      <div v-if="contact" class="actions">
        <button v-if="me" type="button" class="face" data-role="me" :aria-label="t('chat.me.open', { name: me.name })" @click="choosing = true"><AvatarBlob :seed="me.seed" :asset-id="me.avatarId" :size="30" shape="round" /></button>
        <RouterLink :to="infoRoute" class="info" data-part="button" :aria-label="t('chat.more')"><Icon name="menu" :size="26" /></RouterLink>
      </div>
    </template>
    <template v-if="look" #top><ChatBackdrop :look="look" /></template>
    <AsyncBlock :loading="loading || (!look && !!contact)" :error="error" @retry="reload">
      <EmptyState v-if="!contact || !look" :text="t('chat.missing')" />
      <div v-else ref="scroller" class="log" role="log" :aria-label="t('chat.log')" @click="drawer = ''">
        <NowBar v-if="!group" :context="context" />
        <template v-for="{ m, stamp, face, label, event, name, speaker: by } in rows" :key="m.id">
          <p v-if="stamp" class="stamp chip">{{ stamp }}</p>
          <MessageItem v-if="m.from === 'me'" :message="m" :look="look" :face="me" :face-label="t('chat.me.open', { name: me?.name ?? '' })" :read="m.id === lastRead" :event="event" :shake="shaking === 'me'" :quote="quoted(m.quote)" :mark="marked === m.id" :context="context" @jump="jump(m.quote!)" @answer="respond(m, $event)" @open="menu.show(m)" @play="voice.play(m)" @face="choosing = true" />
          <MessageItem
            v-else :message="m" :look="look" :face="face" :face-label="label" :name="name" :who="by ?? contact.name" :speaker="by" :event="event" :shake="shaking === (m.who ?? contact.characterId)" :quote="quoted(m.quote)" :mark="marked === m.id" :context="context"
            @jump="jump(m.quote!)" @answer="respond(m, $event)" @open="menu.show(m)" @play="voice.play(m)" @face="m.who ? who = m.who : router.push(infoRoute)" @poke="poke(m.who)" @memory="router.push({ ...infoRoute, query: { ...infoRoute.query, open: 'memory' } })"
          />
        </template>
        <template v-for="(line, i) in writing?.bubbles" :key="i">
          <StepList v-if="line.steps" :steps="line.steps" @decide="decide" />
          <MessageItem v-else :message="drafted(line, i)" :look="look" :face="speaker(line.who) ?? contact" :name="nameOver(line.who, writing!.bubbles[i - 1])" :quote="quoted(line.quote)" live @jump="jump(line.quote!)" />
        </template>
        <ChatRow v-if="writing && !waiting" side="him" :look="look" :face="contact"><ChatBubble role="char"><TypingDots :label="t('chat.typing', { name: contact.name })" /></ChatBubble></ChatRow>
        <RoomNotice v-else-if="!writing && !blocked" class="chip" :failure="failure" :ready="aiReady" :waiting="messages.at(-1)?.from === 'me' && !messages.at(-1)?.call && messages.at(-1)?.event?.kind !== 'accept'" :swappable="swappable" @again="again()" @swap="swap" />
        <DownButton v-if="away" :count="messages.length" @down="toBottom" />
      </div>
    </AsyncBlock>
    <template #bottom>
      <div v-if="contact" class="bottom">
        <BlockedBar v-if="blocked" :text="t('chat.block.shut')" :action="t('chat.block.free')" @free="act((r) => r.setBlocked(contact!.characterId!, false))" />
        <QuoteBlock v-if="quoting && !blocked" :quote="quoting" closable @jump="jump(quoting)" @close="drop" />
        <MentionBar v-if="hits.length || everyone" :members="hits" :everyone="everyone" @pick="mention" />
        <StickerHint v-if="hinted.length && !blocked" :list="hinted" @pick="sticker($event, true)" />
        <RoomComposer v-if="!blocked" ref="composer" v-model="draft" v-model:drawer="drawer" :writing="!!writing" :has-ideas="ideas.length > 0" :hint="t(contact.agent ? 'chat.agent.placeholder' : 'chat.placeholder')" @send="submit" @stop="stop" @image="image" @sticker="sticker" @voice="voice.speak">
          <template #ideas><IdeaPanel :list="ideas" :state="ideaState" @pick="fill" @send="send({ text: $event })" @refresh="newIdeas" @settings="ideaOpen = true" /></template>
          <template #plus><PlusPanel :chat-id="id" :agent="!!contact.agent" :can-call="!!(contact.characterId || contact.members)" @pick="source = $event" @speak="speak" @dial="voice.dial" /></template>
        </RoomComposer>
      </div>
    </template>
    <MemberSheet v-model:open="memberOpen" :member="member" :gone="gone" in-room @poke="poke" @mention="mention" @change="change" @remove="remove" />
    <ShareSheet v-model:source="source" :context="context" @share="share" />
    <PlusSheet v-model:source="source" :context="context" :people="everybody" :group="group" @send="share" />
    <StatusSheet v-model:open="statusOpen" :contact="contact" @save="act((r) => r.update(id, $event))" />
    <IdeaSheet v-model:open="ideaOpen" :chat-id="id" />
    <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.hint')" @pick="become" />
    <MessageSheet v-model:open="menuOpen" :message="picked" :is-last="isLast" :is-last-turn="isLastTurn" :mute="blocked" :name-of="menu.nameOf" @act="menu.onAct" @edit="menu.onEdit" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; }
  .actions > * { position: relative; width: 44px; height: 40px; display: grid; place-items: center; color: inherit; border-radius: 50%; }
  .actions :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .actions > *::after { content: ''; position: absolute; inset: -2px 0; }
  .actions > :hover { opacity: 0.8; }
  .log { height: 100%; overflow-y: auto; overscroll-behavior-y: contain; overflow-anchor: none; scrollbar-width: none; display: flex; flex-direction: column; gap: 18px; padding: 16px 14px 18px; }
  .log::-webkit-scrollbar { display: none; }
  .stamp { align-self: center; font-size: 12.5px; line-height: 1.5; color: var(--text-soft); }
  .log > :deep(.system) { color: var(--text-soft); }
}
</style>
