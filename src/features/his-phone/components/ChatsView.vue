<script setup lang="ts">
// 他的訊息：和你的那段放最前面（有沒送出的草稿會寫著），下面是你們的群聊和別人；點一段進去看。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon } from '@/ui'
import { usePeek } from '../composables/usePeek'
import { useWhen } from '../composables/useWhen'
import { lineText } from '../logic/lines'
import type { ChatLog, HisAppData } from '../types'
import AppPage from './AppPage.vue'
import KeptView from './KeptView.vue'
import ThreadView from './ThreadView.vue'

const OURS = 'us'
const KEPT = 'kept'
const props = defineProps<{ data: HisAppData['chats'] }>()
const { t } = useI18n()
const when = useWhen()
const { item, open, saw } = usePeek()
/** 還沒聊過、但他已經打了草稿時，也要有這一段。 */
const logs = computed<ChatLog[]>(() => props.data.logs)
const log = computed(() => logs.value.find((c) => c.id === item.value))
const last = (c: ChatLog): string => { const l = c.lines.at(-1); return l ? lineText(l) : '' }
function read(c: ChatLog): void {
  // 群聊你本來就看得到，不算偷看。
  if (c.id !== OURS && !c.group) saw(t('his-phone.seen.chat', { name: c.name }))
  open(c.id)
}
function look(): void {
  saw(t('his-phone.seen.kept', { text: props.data.kept![0].text }))
  open(KEPT)
}
</script>

<template>
  <ThreadView v-if="log" :key="log.id" :log="log" :draft="log.id === OURS ? data.draft : undefined" :ours="log.id === OURS" />
  <KeptView v-else-if="item === KEPT && data.kept" :lines="data.kept" />
  <AppPage v-else :title="t('his-phone.apps.chats')">
    <div v-if="logs.length" class="list">
      <button v-if="data.kept" type="button" class="chat" data-chat="kept" @click="look">
        <span class="mark"><Icon name="star" :size="25" /></span>
        <span class="who"><span class="name">{{ t('his-phone.chats.kept') }}</span><span class="last">{{ data.kept[0].text }}</span></span>
        <span class="time">{{ data.kept.length }}</span>
      </button>
      <button v-for="c in logs" :key="c.id" type="button" class="chat" :data-chat="c.id" @click="read(c)">
        <AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="52" shape="round" />
        <span class="who">
          <span class="name">{{ c.name }}<Icon v-if="c.id === OURS" name="pin" :size="13" :aria-label="t('his-phone.pinned')" /></span>
          <span class="last"><b v-if="c.id === OURS && data.draft">{{ t('his-phone.chats.draft') }}</b>{{ c.id === OURS && data.draft ? data.draft.text : last(c) }}</span>
        </span>
        <time class="time">{{ when(c.at) }}</time>
      </button>
    </div>
    <p v-else class="none">{{ t('common.empty') }}</p>
  </AppPage>
</template>

<style scoped>
@layer features {
  .list { margin-inline: -18px; }
  .chat { position: relative; width: 100%; min-height: 76px; padding: 11px 18px; display: flex; align-items: center; gap: 13px; text-align: start; color: inherit; }
  .chat:active { background: rgb(var(--his-text-rgb) / 0.06); }
  .chat :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .chat + .chat::before { content: ''; position: absolute; top: 0; left: 83px; right: 0; height: 1px; background: rgb(var(--his-text-rgb) / 0.08); }
  .mark { flex: none; width: 52px; height: 52px; display: grid; place-items: center; border-radius: 50%; color: var(--his-accent); background: rgb(var(--his-text-rgb) / 0.07); }
  .mark svg { fill: currentColor; }
  .who { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .name { display: flex; align-items: center; gap: 5px; font-size: 16.5px; font-weight: 600; }
  .name svg { color: var(--his-accent); }
  .last { font-size: 14px; color: rgb(var(--his-text-rgb) / 0.58); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .last b { margin-inline-end: 6px; font-weight: 500; color: var(--his-alert); }
  .time { align-self: flex-start; padding-top: 5px; font-size: 12.5px; color: rgb(var(--his-text-rgb) / 0.5); }
  .none { padding: 60px 0; text-align: center; font-size: 15px; color: rgb(var(--his-text-rgb) / 0.55); }
}
</style>
