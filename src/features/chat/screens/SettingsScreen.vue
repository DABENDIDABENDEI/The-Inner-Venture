<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { aiReady } from '@/core/ai'
import HelpButton from '@/ui/components/HelpButton.vue'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, BottomSheet, Icon, TextField, ChoiceSheet, EmptyState, IdentitySheet, ModalDialog } from '@/ui'
import BondSheet from '../components/BondSheet.vue'
import BookShelf from '../components/BookShelf.vue'
import LampGrid from '../components/LampGrid.vue'
import MemorySheet from '../components/MemorySheet.vue'
import NoteBook from '../components/NoteBook.vue'
import DaysSheet from '../components/DaysSheet.vue'
import InfoRow from '../components/InfoRow.vue'
import QuickStickers from '../components/QuickStickers.vue'
import StatusSheet from '../components/StatusSheet.vue'
import { useBond } from '../composables/useBond'
import { useChatSettings } from '../composables/useChatSettings'
import { useMyFace } from '../composables/useMyFace'
import { isBlocked } from '../logic/block'
import { dayCount } from '../logic/days'
import { CUE_LEVELS, type CueLevel } from '../types'

const { t } = useI18n()
const { id, contact, options, form, links, loading, error, thinking, load, save, type, remember, wipe, block } = useChatSettings()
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
const cuesOpen = ref(false)
const memoryOpen = ref(false)
const bondOpen = ref(false)
const daysOpen = ref(false)
const statusOpen = ref(false)
const asking = ref<'block' | 'clear' | 'remove'>()
const confirming = computed({ get: () => !!asking.value, set: (v) => { if (!v) asking.value = undefined } })
function sure(): void { void (asking.value === 'block' ? block(true) : wipe(asking.value === 'remove')) }
function toggle(key: string, on: boolean): void {
  void save({ links: { ...form.links, [key]: on } })
}

const router = useRouter()
const profile = ref(false)
const notebook = ref(false)
const shelf = ref(false)
const group = ref('')
const active = computed(() => groups.value.find(g => g.kind === group.value))
const lamps = computed({ get: () => !!active.value, set: (open) => { if (!open) group.value = '' } })

</script>

<template>
  <AppScreen screen="chat-settings" feature="chat" :title="t('chat.settings.infoTitle')" help="" :back-to="back" frost class="settings" :aria-label="t('chat.more')">
    <template #end>
      <button v-if="contact" class="more" type="button" :aria-label="t('chat.settings.profile')" @click="profile = true"><Icon name="more" :stroke-width="3.2" /></button>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!contact" :text="t('chat.missing')" />
      <div v-else class="page">
        <div class="ticket">
          <div class="caption">
            <span>{{ t('chat.settings.ticket') }}</span>
            <button type="button" @click="profile = true">{{ t('chat.settings.editProfile') }}</button>
          </div>
          <div class="who">
            <button type="button" class="face" :aria-label="t('chat.settings.avatar')" @click="profile = true">
              <AvatarBlob :seed="contact.seed" :asset-id="contact.avatarId" :size="70" shape="round" />
            </button>
            <div class="person">
              <button type="button" class="name" data-open="nickname" @click="profile = true">{{ form.nickname.trim() || contact.name }}</button>
              <button v-if="contact.characterId && bond?.name" type="button" class="signature" @click="bondOpen = true">
                <Icon name="heart" :size="15" /><span>{{ bond.name }}</span>
              </button>
              <span v-else-if="contact.status" class="signature">{{ contact.status }}</span>
            </div>
          </div>
          <div v-if="me" class="tear" aria-hidden="true"></div>
          <InfoRow v-if="me" icon="user" data-role="me" :label="t('chat.settings.identity')" :value="me.name" @click="choosing = true" />
        </div>
        <QuickStickers :character-id="contact.characterId" :pinned="form.pinned" @pin="save({ pinned: !form.pinned })" />
        <h2><span>01</span>{{ t('chat.settings.story') }}</h2>
        <section>
          <InfoRow icon="calendar" data-open="days" :label="t('chat.days.title')" :value="form.since ? t('chat.days.nth', { n: dayCount(form.since) }) : t('chat.days.none')" @click="daysOpen = true" />
          <InfoRow icon="bolt" data-open="status" :label="t('chat.status.title')" :value="contact.mood?.name || contact.status" @click="statusOpen = true" />
          <InfoRow v-if="contact.characterId" icon="heart" data-open="bond" :label="t('chat.bond.title')" @click="bondOpen = true" />
          <InfoRow icon="archive" data-set="memory" :label="t('chat.memory.title')" :value="t('chat.settings.count', { n: form.memoryItems.length })" :preview="form.memoryItems[0]?.text" @click="memoryOpen = true" />
          <InfoRow v-if="contact.characterId" icon="book" data-open="notes" :label="t('chat.notes.title')" :value="t('chat.settings.pending', { n: notes.filter(n => !n.done).length })" @click="notebook = true" />
        </section>
        <h2><span>02</span>{{ t('chat.settings.preferences') }}</h2>
        <section>
          <InfoRow icon="palette" data-open="look" :label="t('chat.look.title')" @click="router.push(featureRoute('chat', 'look', { id }))" />
          <InfoRow v-if="isUsable('worldbook')" icon="list" data-open="books" :label="t('chat.settings.bookLabel')" :value="t('chat.settings.bookCount', { n: options.books.filter(b => b.on).length })" @click="shelf = true" />
          <InfoRow v-if="presetName" icon="bulb" data-set="preset" :label="t('chat.settings.presetShort')" :value="presetName" @click="presetOpen = true" />
          <InfoRow v-for="g in groups" :key="g.kind" :icon="g.kind === 'knows' ? 'eye' : 'sparkle'" :data-open="g.kind" :label="t(`chat.settings.${g.kind}`)" :value="`${g.on} / ${g.items.length}`" @click="group = g.kind" />
          <InfoRow v-if="contact.characterId" icon="bell" data-set="cues" :label="t('chat.cues.title')" :value="t(`chat.cues.${form.cues}`)" @click="cuesOpen = true" />
          <InfoRow v-if="isUsable('prompts')" icon="search" data-quick="prompts" :label="t('chat.settings.quick.prompts')" @click="router.push(featureRoute('prompts', 'preview', { chat: id }))" />
        </section>
        <div class="end">
          <button v-if="contact.characterId" type="button" data-act="block" @click="isBlocked(contact) ? block(false) : asking = 'block'">{{ t(isBlocked(contact) ? 'chat.block.free' : 'chat.block.title') }}</button>
          <button type="button" @click="asking = 'clear'">{{ t('chat.settings.clear') }}</button>
          <button type="button" @click="asking = 'remove'">{{ t('chat.settings.remove') }}</button>
        </div>
      </div>
    </AsyncBlock>
    <BottomSheet v-model:open="profile" :title="t('chat.settings.profile')">
      <div v-if="contact" class="profile">
        <ImagePicker :model-value="contact.portraitId" :label="t('chat.settings.avatar')" @update:model-value="save({ portraitId: $event ?? '' })" />
        <div data-set="nickname"><TextField :model-value="form.nickname" :label="t('chat.settings.nickname') + ' · ' + t('chat.settings.nicknameHint')" :placeholder="t('chat.settings.nicknameAsk')" @update:model-value="type({ nickname: $event })" /></div>
        <RouterLink v-if="!aiReady" to="/settings/api">{{ t('chat.settings.signal') }}</RouterLink>
        <p v-else>{{ contact.status }}</p>
        <HelpButton help-key="chat.help" :title="t('chat.more')" />
      </div>
    </BottomSheet>
    <BottomSheet v-model:open="notebook" :title="t('chat.notes.title')">
      <NoteBook :chat-id="id" :notes="notes" :busy="busy === 'notes'" @add="addNote" @toggle="toggleNote" @remove="removeNote" @ask="ask('notes')" />
    </BottomSheet>
    <BottomSheet v-model:open="shelf" :title="t('chat.settings.books')"><BookShelf :books="options.books" /></BottomSheet>
    <BottomSheet v-model:open="lamps" :title="active && t(`chat.settings.${active.kind}`)">
      <LampGrid v-if="active" :items="active.items" :label="t(`chat.settings.${active.kind}`)" @toggle="toggle" />
    </BottomSheet>
    <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.hint')" @pick="become" />
    <ChoiceSheet v-model:open="presetOpen" :model-value="form.presetId" :title="t('chat.settings.preset')" :options="presets" @update:model-value="save({ presetId: $event })" />
    <ChoiceSheet v-model:open="cuesOpen" :model-value="form.cues" :title="t('chat.cues.title')" :hint="t('chat.cues.hint')" :options="CUE_LEVELS.map((id) => ({ id, label: t(`chat.cues.${id}`) }))" @update:model-value="save({ cues: $event as CueLevel })" />
    <BondSheet v-model:open="bondOpen" :chat-id="id" :bond="bond" :busy="busy === 'bond'" @save="writeBond" @ask="ask('bond')" />
    <StatusSheet v-model:open="statusOpen" :contact="contact" @save="save" />
    <DaysSheet v-model:open="daysOpen" :since="form.since" @save="save({ since: $event })" />
    <MemorySheet v-model:open="memoryOpen" :chat-id="id" :items="form.memoryItems" :thinking="thinking" :organize="remember" @change="save({ memoryItems: $event, memory: $event.map(item => item.text).join('\n') })" />
    <ModalDialog
      v-model:open="confirming"
      :title="asking === 'block' ? t('chat.block.confirm', { name: contact?.name ?? '' }) : t(`chat.settings.${asking ?? 'clear'}Confirm`)"
      :message="asking === 'block' ? t(isUsable('sms') ? 'chat.block.hintSms' : 'chat.block.hint') : t('chat.settings.wipeHint')"
      :confirm-text="asking === 'block' ? t('chat.block.title') : undefined" danger @confirm="sure"
    />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .settings { color: var(--text); text-shadow: none; }

  .more { color: var(--text-soft); }
  .more svg { transform: rotate(90deg); }
  .settings :deep([data-back]) { color: inherit; }
  .profile :deep([data-part='help-button']) { min-width: 44px; height: 44px; }
  .settings :deep([data-back]), .more { width: 44px; height: 44px; display: grid; place-items: center; border: none; background: none; box-shadow: none; }
  .page { max-width: 540px; margin: auto; padding-bottom: 18px; }
  .settings :deep(.title) { font-size: 17px; letter-spacing: normal; font-weight: 600; }
  .page section, .ticket { background: var(--info-card, var(--panel-bg)); border: 1px solid var(--hairline); border-radius: 19px; padding-inline: 16px; }
  .ticket { padding-top: 4px; }
  .caption, .who, .signature, h2 { display: flex; align-items: center; }
  .caption { justify-content: space-between; color: var(--text-soft); font-size: 12px; letter-spacing: 1.4px; }
  .caption button { min-width: 44px; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--accent); text-align: end; }
  .who { gap: 16px; padding-bottom: 12px; }
  .face { flex: none; border: 3px solid transparent; border-radius: 50%; outline: 1px solid color-mix(in srgb, var(--accent) 50%, transparent); }
  .person { flex: 1; min-width: 0; }
  .name, .signature { width: 100%; min-height: 44px; text-align: start; overflow-wrap: anywhere; }
  .name { display: block; font: 700 23px/1.3 'Noto Serif TC', 'PMingLiU', serif; }
  .signature { gap: 6px; align-items: flex-start; padding-top: 6px; color: var(--text-soft); font-size: 14px; line-height: 1.45; }
  .signature svg { flex: none; color: var(--accent); margin-top: 3px; }
  .tear { position: relative; margin-inline: -16px; height: 1px; background: repeating-linear-gradient(to right, color-mix(in srgb, var(--text-soft) 36%, transparent) 0 3px, transparent 3px 6px) center / calc(100% - 32px) 1px no-repeat; }
  .tear::before, .tear::after { content: ''; position: absolute; top: -11px; width: 10px; height: 20px; background: var(--pack-paper, var(--frost-bg)); border: 1px solid var(--hairline); }
  .tear::before { left: 0; border-radius: 0 12px 12px 0; border-left: none; }
  .tear::after { right: 0; border-radius: 12px 0 0 12px; border-right: none; }
  h2 { gap: 10px; min-height: 46px; font-size: 16px; font-weight: 600; }
  h2 span { color: var(--accent); font: 12px monospace; }
  h2::after { content: ''; flex: 1; height: 1px; background: var(--hairline); }
  .end { padding: 12px 0; }
  .end, .profile { display: grid; gap: 8px; }
  .end button { color: var(--danger); min-height: 46px; font-size: 16px; }
  .profile { gap: 18px; overflow-wrap: anywhere; }
  .profile a { color: inherit; min-height: 44px; }
}
</style>