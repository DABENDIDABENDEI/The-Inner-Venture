<script setup lang="ts">
// 群聊信息：成員、群名、誰說話、和私聊互通、記憶和共同待辦，下面是和一對一共用的對話設置。
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import HelpButton from '@/ui/components/HelpButton.vue'
import ImagePicker from '@/ui/components/ImagePicker.vue'
import { BottomSheet, ChoiceSheet, GlassButton, IdentitySheet, ModalDialog, TextField } from '@/ui'
import InfoPage from '../components/InfoPage.vue'
import InfoPreferences from '../components/InfoPreferences.vue'
import InfoRow from '../components/InfoRow.vue'
import InfoSection from '../components/InfoSection.vue'
import InfoTicket from '../components/InfoTicket.vue'
import MemberGrid from '../components/MemberGrid.vue'
import MemberSheet from '../components/MemberSheet.vue'
import MemorySheet from '../components/MemorySheet.vue'
import NoteBook from '../components/NoteBook.vue'
import PickMembers from '../components/PickMembers.vue'
import QuickStickers from '../components/QuickStickers.vue'
import { useBond } from '../composables/useBond'
import { useChatSettings } from '../composables/useChatSettings'
import { useMyFace } from '../composables/useMyFace'
import { MOST } from '../logic/group'
import { CUE_LEVELS, TALKS, type CueLevel, type Talk } from '../types'

const { t } = useI18n()
const router = useRouter()
const { id, contact, options, form, links, loading, error, thinking, load, save, remember, wipe, seat, setMember, rename } = useChatSettings()
const { me, choosing, become } = useMyFace(contact)
const { notes, busy, ask, addNote, toggleNote, removeNote } = useBond(id)
const back = `/app/chat/room?id=${encodeURIComponent(id)}`
const members = computed(() => contact.value?.members ?? [])
const ids = computed(() => members.value.map((m) => m.id))

const picked = ref('')
const member = computed(() => members.value.find((m) => m.id === picked.value))
const memberOpen = computed({ get: () => !!member.value, set: (v) => { if (!v) picked.value = '' } })
const adding = ref(false)
const profile = ref(false)
const name = ref('')
const talkOpen = ref(false)
const cuesOpen = ref(false)
const recallOpen = ref(false)
const memoryOpen = ref(useRoute().query.open === 'memory')
const notebook = ref(false)
const asking = ref<'clear' | 'remove'>()
const confirming = computed({ get: () => !!asking.value, set: (v) => { if (!v) asking.value = undefined } })
const YES = 'on'
function edit(): void {
  name.value = form.nickname
  profile.value = true
}
function add(more: string[]): void {
  adding.value = false
  void seat([...ids.value, ...more])
}
function saveName(): void {
  profile.value = false
  void rename(name.value.trim().slice(0, 20))
}
</script>

<template>
  <InfoPage screen="chat-group" :title="t('chat.group.info')" :back="back" :loading="loading" :error="error" :ready="!!contact?.members" :more="t('chat.group.ticket')" @retry="load" @more="edit">
    <template v-if="contact">
      <InfoTicket :caption="t('chat.group.ticket')" :face="contact" :face-label="t('chat.group.avatar')" :name="contact.name" :me="me" @edit="edit" @identity="choosing = true">
        <span class="signature">{{ t('chat.group.count', { n: members.length }) }}</span>
        <template #under><MemberGrid :members="members" :full="members.length >= MOST" @pick="picked = $event" @add="adding = true" /></template>
      </InfoTicket>
      <QuickStickers :pinned="form.pinned" @pin="save({ pinned: !form.pinned })" />
      <InfoSection no="01" :title="t('chat.group.membersOf')">
        <InfoRow icon="mic" data-set="talk" :label="t('chat.group.talk.title')" :value="t(`chat.group.talk.${form.talk}`)" @click="talkOpen = true" />
        <InfoRow icon="link" data-set="recall" :label="t('chat.group.recall.title')" :value="t(`chat.group.recall.${form.recall ? 'on' : 'off'}`)" @click="recallOpen = true" />
        <InfoRow icon="archive" data-set="memory" :label="t('chat.memory.title')" :value="t('chat.settings.count', { n: form.memoryItems.length })" :preview="form.memoryItems[0]?.text" @click="memoryOpen = true" />
        <InfoRow icon="book" data-open="notes" :label="t('chat.notes.title')" :value="t('chat.settings.pending', { n: notes.filter((n) => !n.done).length })" @click="notebook = true" />
        <InfoRow icon="search" data-open="history" :label="t('chat.history.title')" @click="router.push(featureRoute('chat', 'history', { id }))" />
      </InfoSection>
      <InfoPreferences :id="id" :options="options" :preset-id="form.presetId" :agent="!!contact.agent" :links="links" :choices="form.links" @save="save">
        <InfoRow v-if="form.talk !== 'called'" icon="bell" data-set="cues" :label="t('chat.cues.title')" :value="t(`chat.cues.${form.cues}`)" @click="cuesOpen = true" />
      </InfoPreferences>
    </template>
    <template #end>
      <button type="button" @click="asking = 'clear'">{{ t('chat.settings.clear') }}</button>
      <button type="button" @click="asking = 'remove'">{{ t('chat.group.remove') }}</button>
    </template>
    <template #sheets>
      <BottomSheet v-model:open="profile" :title="t('chat.group.ticket')">
        <div v-if="contact" class="profile">
          <ImagePicker :model-value="contact.portraitId" :label="t('chat.group.avatar')" @update:model-value="save({ portraitId: $event ?? '' })" />
          <div data-set="name"><TextField v-model="name" :label="t('chat.group.name')" :placeholder="t('chat.group.nameAsk')" /></div>
          <HelpButton help-key="chat.help" :title="t('chat.group.info')" />
        </div>
        <template #actions><GlassButton block data-act="save-name" @click="saveName">{{ t('common.save') }}</GlassButton></template>
      </BottomSheet>
      <MemberSheet v-model:open="memberOpen" :member="member" @change="setMember" @remove="seat(ids.filter((x) => x !== $event))" />
      <PickMembers v-model:open="adding" :inside="ids" @done="add" />
      <ChoiceSheet v-model:open="talkOpen" :model-value="form.talk" :title="t('chat.group.talk.title')" :hint="t('chat.group.talk.hint')" :options="TALKS.map((x) => ({ id: x, label: t(`chat.group.talk.${x}`) }))" @update:model-value="save({ talk: $event as Talk })" />
      <ChoiceSheet v-model:open="cuesOpen" :model-value="form.cues" :title="t('chat.cues.title')" :hint="t('chat.cues.groupHint')" :options="CUE_LEVELS.map((x) => ({ id: x, label: t(`chat.cues.${x}`) }))" @update:model-value="save({ cues: $event as CueLevel })" />
      <ChoiceSheet v-model:open="recallOpen" :model-value="form.recall ? 'on' : 'off'" :title="t('chat.group.recall.title')" :hint="t('chat.group.recall.hint')" :options="['on', 'off'].map((x) => ({ id: x, label: t(`chat.group.recall.${x}`) }))" @update:model-value="save({ recall: $event === YES })" />
      <BottomSheet v-model:open="notebook" :title="t('chat.notes.title')">
        <NoteBook :chat-id="id" :notes="notes" :busy="busy === 'notes'" @add="addNote" @toggle="toggleNote" @remove="removeNote" @ask="ask('notes')" />
      </BottomSheet>
      <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.groupHint')" @pick="become" />
      <MemorySheet v-model:open="memoryOpen" :chat-id="id" :items="form.memoryItems" :every="form.memoryEvery" :thinking="thinking" :organize="remember" @every="save({ memoryEvery: $event })" @change="save({ memoryItems: $event, memory: $event.map((x) => x.text).join('\n') })" />
      <ModalDialog
        v-model:open="confirming" danger :title="asking === 'remove' ? t('chat.group.removeConfirm', { name: contact?.name ?? '' }) : t('chat.settings.clearConfirm')"
        :message="t(asking === 'remove' ? 'chat.group.removeHint' : 'chat.settings.wipeHint')" @confirm="wipe(asking === 'remove')"
      />
    </template>
  </InfoPage>
</template>

<style scoped>
@layer features {
  .profile { display: grid; gap: 18px; overflow-wrap: anywhere; }
  .profile :deep([data-part='help-button']) { min-width: 44px; height: 44px; }
}
</style>
