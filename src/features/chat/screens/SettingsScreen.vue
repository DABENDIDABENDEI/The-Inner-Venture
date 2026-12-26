<script setup lang="ts">
// 聊天設定：東西長什麼樣就畫成什麼樣，不用點開就看得到。
// 小手機（稱呼、身分、提示詞、置頂）→ 貼紙捷徑 → 他怎麼看你們 → 你們的小本子 → 便條（他記得的事）→ 書架（世界書）→ 燈（他會知道、他可以做）。
import { computed, ref } from 'vue'
import { isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, ChoiceSheet, EmptyState, IdentitySheet, ModalDialog } from '@/ui'
import BondCard from '../components/BondCard.vue'
import BondSheet from '../components/BondSheet.vue'
import BookShelf from '../components/BookShelf.vue'
import LampGrid from '../components/LampGrid.vue'
import MemoryNotes from '../components/MemoryNotes.vue'
import MemorySheet from '../components/MemorySheet.vue'
import NoteBook from '../components/NoteBook.vue'
import PocketPhone from '../components/PocketPhone.vue'
import QuickStickers from '../components/QuickStickers.vue'
import { useBond } from '../composables/useBond'
import { useChatSettings } from '../composables/useChatSettings'
import { useMyFace } from '../composables/useMyFace'

const { t } = useI18n()
const { id, contact, options, form, links, loading, error, thinking, load, save, type, remember, wipe } = useChatSettings()
const { me, choosing, become } = useMyFace(contact)
const { bond, notes, busy, ask, writeBond, addNote, toggleNote, removeNote } = useBond(id)
const back = `/app/chat/room?id=${encodeURIComponent(id)}`

const presets = computed(() => [{ id: '', label: t('chat.settings.follow') }, ...options.value.presets])
// 選過的那組被刪掉時，實際上就是跟著目前的。
const presetName = computed(() => (options.value.presets.length ? (presets.value.find((p) => p.id === form.presetId) ?? presets.value[0])?.label : undefined))
const groups = computed(() => (['knows', 'actions'] as const).map((kind) => {
  const items = links.value.filter((l) => l.kind === kind)
  return { kind, items, on: items.filter((l) => l.on).length }
}).filter((g) => g.items.length))

const presetOpen = ref(false)
const memoryOpen = ref(false)
const bondOpen = ref(false)
const asking = ref<'clear' | 'remove'>()
const confirming = computed({ get: () => !!asking.value, set: (v) => { if (!v) asking.value = undefined } })
function toggle(key: string, on: boolean): void {
  void save({ links: { ...form.links, [key]: on } })
}
</script>

<template>
  <AppScreen screen="chat-settings" feature="chat" :title="t('chat.more')" :back-to="back" frost>
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!contact" :text="t('chat.missing')" />
      <div v-else class="page">
        <div class="part">
          <PocketPhone
            :contact="contact" :me="me" :nickname="form.nickname" :preset="presetName" :pinned="form.pinned"
            @rename="type({ nickname: $event })" @pick-me="choosing = true" @pick-preset="presetOpen = true" @pin="save({ pinned: $event })"
          />
          <QuickStickers :chat-id="id" :character-id="contact.characterId" />
        </div>
        <div class="part">
          <template v-if="contact.characterId">
            <section><h3>{{ t('chat.bond.title') }}</h3><BondCard :bond="bond" :busy="busy === 'bond'" @edit="bondOpen = true" /></section>
            <section>
              <h3>{{ t('chat.notes.title') }}</h3>
              <NoteBook :chat-id="id" :notes="notes" :busy="busy === 'notes'" @add="addNote" @toggle="toggleNote" @remove="removeNote" @ask="ask('notes')" />
            </section>
          </template>
          <section><h3>{{ t('chat.memory.title') }}</h3><MemoryNotes :text="form.memory" @edit="memoryOpen = true" /></section>
          <section v-if="isUsable('worldbook')"><h3>{{ t('chat.settings.books') }}</h3><BookShelf :books="options.books" /></section>
          <section v-for="(g, i) in groups" :key="g.kind">
            <h3>{{ t(`chat.settings.${g.kind}`) }}<small>{{ g.on }}/{{ g.items.length }}<template v-if="!i"> · {{ t('chat.settings.lampHint') }}</template></small></h3>
            <LampGrid :items="g.items" :label="t(`chat.settings.${g.kind}`)" @toggle="toggle" />
          </section>
          <div class="end">
            <button type="button" @click="asking = 'clear'">{{ t('chat.settings.clear') }}</button>
            <button type="button" @click="asking = 'remove'">{{ t('chat.settings.remove') }}</button>
          </div>
        </div>
      </div>
    </AsyncBlock>
    <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.hint')" @pick="become" />
    <ChoiceSheet v-model:open="presetOpen" :model-value="form.presetId" :title="t('chat.settings.preset')" :options="presets" @update:model-value="save({ presetId: $event })" />
    <BondSheet v-model:open="bondOpen" :chat-id="id" :bond="bond" :busy="busy === 'bond'" @save="writeBond" @ask="ask('bond')" />
    <MemorySheet v-model:open="memoryOpen" :chat-id="id" :text="form.memory" :thinking="thinking" @type="type({ memory: $event })" @organize="remember" />
    <ModalDialog v-model:open="confirming" :title="t(`chat.settings.${asking ?? 'clear'}Confirm`)" :message="t('chat.settings.wipeHint')" danger @confirm="wipe(asking === 'remove')" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .page { max-width: 520px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; padding: 2px 0 20px; }
  .part { display: flex; flex-direction: column; gap: 18px; }
  h3 { margin: 0 4px 8px; display: flex; align-items: baseline; gap: 8px; font-size: 14.5px; font-weight: var(--weight-regular); letter-spacing: 1px; }
  small { font-size: 12px; letter-spacing: 0; color: var(--text-soft); }
  .end { display: flex; justify-content: center; gap: 12px; }
  .end button { min-height: 44px; padding: 0 14px; color: var(--danger); font-size: 13px; }
  .end button:hover { text-decoration: underline; }
  @container phone (min-width: 760px) and (min-height: 481px) {
    .page { max-width: 960px; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 32px; align-items: start; }
  }
}
</style>
