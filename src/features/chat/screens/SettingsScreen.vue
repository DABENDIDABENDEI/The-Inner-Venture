<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { aiReady } from '@/core/ai'
import HelpButton from '@/ui/components/HelpButton.vue'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { BottomSheet, Icon, TextField, ChoiceSheet, IdentitySheet, ModalDialog } from '@/ui'
import BondSheet from '../components/BondSheet.vue'
import MemorySheet from '../components/MemorySheet.vue'
import NoteBook from '../components/NoteBook.vue'
import DaysSheet from '../components/DaysSheet.vue'
import InfoPreferences from '../components/InfoPreferences.vue'
import InfoPage from '../components/InfoPage.vue'
import InfoRow from '../components/InfoRow.vue'
import InfoSection from '../components/InfoSection.vue'
import InfoTicket from '../components/InfoTicket.vue'
import QuickStickers from '../components/QuickStickers.vue'
import StatusSheet from '../components/StatusSheet.vue'
import VoiceSheet from '../components/VoiceSheet.vue'
import { useBond } from '../composables/useBond'
import { useChatSettings } from '../composables/useChatSettings'
import { useMyFace } from '../composables/useMyFace'
import { isBlocked } from '../logic/block'
import { dayCount } from '../logic/days'
import { CUE_LEVELS, type CueLevel } from '../types'

const { t } = useI18n()
const router = useRouter()
const { id, contact, options, form, links, loading, error, thinking, load, save, type, remember, wipe, block } = useChatSettings()
const { me, choosing, become } = useMyFace(contact)
const { bond, notes, busy, ask, writeBond, addNote, toggleNote, removeNote } = useBond(id)
const back = `/app/chat/room?id=${encodeURIComponent(id)}`

const cuesOpen = ref(false)
const memoryOpen = ref(useRoute().query.open === 'memory')
const bondOpen = ref(false)
const daysOpen = ref(false)
const statusOpen = ref(false)
const voiceOpen = ref(false)
const asking = ref<'block' | 'clear' | 'remove'>()
const confirming = computed({ get: () => !!asking.value, set: (v) => { if (!v) asking.value = undefined } })
function sure(): void { void (asking.value === 'block' ? block(true) : wipe(asking.value === 'remove')) }

const profile = ref(false)
const notebook = ref(false)

</script>

<template>
  <InfoPage screen="chat-settings" :title="t('chat.settings.infoTitle')" :back="back" :loading="loading" :error="error" :ready="!!contact" :more="t('chat.settings.profile')" @retry="load" @more="profile = true">
    <template v-if="contact">
      <InfoTicket :caption="t('chat.settings.ticket')" :face="contact" :face-label="t('chat.settings.avatar')" :name="form.nickname.trim() || contact.name" :me="me" @edit="profile = true" @identity="choosing = true">
        <button v-if="contact.characterId && bond?.name" type="button" class="signature" @click="bondOpen = true">
          <Icon name="heart" :size="15" /><span>{{ bond.name }}</span>
        </button>
        <span v-else-if="contact.status" class="signature">{{ contact.status }}</span>
      </InfoTicket>
      <QuickStickers :character-id="contact.characterId" :pinned="form.pinned" @pin="save({ pinned: !form.pinned })" />
      <InfoSection no="01" :title="t('chat.settings.story')">
        <InfoRow icon="calendar" data-open="days" :label="t('chat.days.title')" :value="form.since ? t('chat.days.nth', { n: dayCount(form.since) }) : t('chat.days.none')" @click="daysOpen = true" />
        <InfoRow icon="bolt" data-open="status" :label="t('chat.status.title')" :value="contact.mood?.name || contact.status" @click="statusOpen = true" />
        <InfoRow v-if="contact.characterId" icon="heart" data-open="bond" :label="t('chat.bond.title')" @click="bondOpen = true" />
        <InfoRow icon="archive" data-set="memory" :label="t('chat.memory.title')" :value="t('chat.settings.count', { n: form.memoryItems.length })" :preview="form.memoryItems[0]?.text" @click="memoryOpen = true" />
        <InfoRow v-if="contact.characterId" icon="book" data-open="notes" :label="t('chat.notes.title')" :value="t('chat.settings.pending', { n: notes.filter(n => !n.done).length })" @click="notebook = true" />
        <InfoRow icon="search" data-open="history" :label="t('chat.history.title')" @click="router.push(featureRoute('chat', 'history', { id }))" />
      </InfoSection>
      <InfoPreferences :id="id" :options="options" :preset-id="form.presetId" :agent="!!contact.agent" :links="links" :choices="form.links" @save="save">
        <InfoRow v-if="contact.characterId" icon="bell" data-set="cues" :label="t('chat.cues.title')" :value="t(`chat.cues.${form.cues}`)" @click="cuesOpen = true" />
        <InfoRow v-if="contact.characterId" icon="mic" data-open="voice" :label="t('chat.voice.sheet')" @click="voiceOpen = true" />
      </InfoPreferences>
    </template>
    <template #end>
      <button v-if="contact?.characterId" type="button" data-act="block" @click="isBlocked(contact) ? block(false) : asking = 'block'">{{ t(isBlocked(contact) ? 'chat.block.free' : 'chat.block.title') }}</button>
      <button type="button" @click="asking = 'clear'">{{ t('chat.settings.clear') }}</button>
      <button type="button" @click="asking = 'remove'">{{ t('chat.settings.remove') }}</button>
    </template>
    <template #sheets>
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
      <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.hint')" @pick="become" />
      <ChoiceSheet v-model:open="cuesOpen" :model-value="form.cues" :title="t('chat.cues.title')" :hint="t('chat.cues.hint')" :options="CUE_LEVELS.map((id) => ({ id, label: t(`chat.cues.${id}`) }))" @update:model-value="save({ cues: $event as CueLevel })" />
      <BondSheet v-model:open="bondOpen" :chat-id="id" :bond="bond" :busy="busy === 'bond'" @save="writeBond" @ask="ask('bond')" />
      <StatusSheet v-model:open="statusOpen" :contact="contact" @save="save" />
      <VoiceSheet v-if="contact?.characterId" v-model:open="voiceOpen" :chat-id="id" :character-id="contact.characterId" />
      <DaysSheet v-model:open="daysOpen" :since="form.since" @save="save({ since: $event })" />
      <MemorySheet v-model:open="memoryOpen" :chat-id="id" :items="form.memoryItems" :every="form.memoryEvery" :thinking="thinking" :organize="remember" @every="save({ memoryEvery: $event })" @change="save({ memoryItems: $event, memory: $event.map(item => item.text).join('\n') })" />
      <ModalDialog
        v-model:open="confirming"
        :title="asking === 'block' ? t('chat.block.confirm', { name: contact?.name ?? '' }) : t(`chat.settings.${asking ?? 'clear'}Confirm`)"
        :message="asking === 'block' ? t(isUsable('sms') ? 'chat.block.hintSms' : 'chat.block.hint') : t('chat.settings.wipeHint')"
        :confirm-text="asking === 'block' ? t('chat.block.title') : undefined" danger @confirm="sure"
      />
    </template>
  </InfoPage>
</template>

<style scoped>
@layer features {
  .profile { display: grid; gap: 18px; overflow-wrap: anywhere; }
  .profile a { color: inherit; min-height: 44px; }
  .profile :deep([data-part='help-button']) { min-width: 44px; height: 44px; }
}
</style>
