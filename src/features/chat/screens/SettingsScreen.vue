<script setup lang="ts">
// 聊天設定：上面是他和捷徑，下面分組。每列直接看得到目前的狀態，長的內容點了才展開或從下面滑出來。
import { computed, ref } from 'vue'
import { isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, ChoiceSheet, EmptyState, IdentitySheet, ModalDialog, ToggleSwitch } from '@/ui'
import BookList from '../components/BookList.vue'
import LinkList from '../components/LinkList.vue'
import MemorySheet from '../components/MemorySheet.vue'
import QuickLinks from '../components/QuickLinks.vue'
import SettingItem from '../components/SettingItem.vue'
import SettingPanel from '../components/SettingPanel.vue'
import { useChatSettings } from '../composables/useChatSettings'
import { useMyFace } from '../composables/useMyFace'

const { t } = useI18n()
const { id, contact, options, form, links, loading, error, thinking, load, save, type, remember, wipe } = useChatSettings()
const { me, choosing, become } = useMyFace(contact)
const back = `/app/chat/room?id=${encodeURIComponent(id)}`

const presets = computed(() => [{ id: '', label: t('chat.settings.follow') }, ...options.value.presets])
// 選過的那組被刪掉時，實際上就是跟著目前的。
const presetName = computed(() => (presets.value.find((p) => p.id === form.presetId) ?? presets.value[0])?.label)
const memories = computed(() => form.memory.split('\n').map((l) => l.trim()).filter(Boolean))
const groups = computed(() => ([['knows', 'sparkle'], ['actions', 'hand']] as const)
  .map(([kind, icon]) => ({ kind, icon, items: links.value.filter((l) => l.kind === kind) })).filter((g) => g.items.length))
const onCount = (items: { on: boolean }[]): string => {
  const n = items.filter((l) => l.on).length
  return n ? t('chat.settings.onCount', { n }) : t('chat.settings.allOff')
}

const sheet = ref<'preset' | 'memory'>()
const sheetOpen = (name: 'preset' | 'memory') => computed({ get: () => sheet.value === name, set: (v) => { sheet.value = v ? name : undefined } })
const presetOpen = sheetOpen('preset')
const memoryOpen = sheetOpen('memory')
const expanded = ref<string>()
function expand(part: string): void { expanded.value = expanded.value === part ? undefined : part }

const asking = ref<'clear' | 'remove'>()
const confirming = computed({ get: () => !!asking.value, set: (v) => { if (!v) asking.value = undefined } })
function toggle(key: string, on: boolean): void {
  void save({ links: { ...form.links, [key]: on } })
}
</script>

<template>
  <AppScreen screen="chat-settings" feature="chat" :title="t('chat.more')" :back-to="back">
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!contact" :text="t('chat.missing')" />
      <div v-else class="page">
        <div class="hero">
          <AvatarBlob :seed="contact.seed" :asset-id="contact.avatarId" :size="88" shape="round" class="face" />
          <h2>{{ contact.name }}</h2>
          <p v-if="contact.status">{{ contact.status }}</p>
        </div>
        <QuickLinks :chat-id="id" :character-id="contact.characterId" />

        <SettingPanel :title="t('chat.settings.groups.chat')">
          <SettingItem icon="edit" :title="t('chat.settings.nickname')" :hint="t('chat.settings.nicknameHint')" data-set="nickname">
            <input class="nickname" :value="form.nickname" :placeholder="t('chat.settings.nicknameEmpty')" :aria-label="t('chat.settings.nickname')" @input="type({ nickname: ($event.target as HTMLInputElement).value })">
          </SettingItem>
          <SettingItem v-if="me" icon="user" :title="t('chat.settings.persona')" :value="me.name" action data-role="me" @action="choosing = true" />
          <SettingItem v-if="options.presets.length" icon="bulb" :title="t('chat.settings.preset')" :value="presetName" action data-set="preset" @action="presetOpen = true" />
          <SettingItem icon="pin" :title="t('chat.settings.pin')">
            <ToggleSwitch :model-value="form.pinned" :label="t('chat.settings.pin')" @update:model-value="save({ pinned: $event })" />
          </SettingItem>
        </SettingPanel>

        <SettingPanel :title="t('chat.settings.groups.mind')">
          <SettingItem icon="heart" :title="t('chat.memory.title')" :hint="memories[0]" :value="memories.length ? t('chat.memory.count', { n: memories.length }) : t('chat.memory.empty')" action data-set="memory" @action="memoryOpen = true" />
          <template v-if="isUsable('worldbook')">
            <SettingItem icon="book" :title="t('chat.settings.books')" :value="t('chat.settings.bookCount', { n: options.books.filter((b) => b.on).length })" :expanded="expanded === 'books'" data-set="books" @action="expand('books')" />
            <BookList v-if="expanded === 'books'" :books="options.books" />
          </template>
          <template v-for="g in groups" :key="g.kind">
            <SettingItem :icon="g.icon" :title="t(`chat.settings.${g.kind}`)" :value="onCount(g.items)" :expanded="expanded === g.kind" :data-set="g.kind" @action="expand(g.kind)" />
            <LinkList v-if="expanded === g.kind" :items="g.items" @toggle="toggle" />
          </template>
        </SettingPanel>

        <SettingPanel :title="t('chat.settings.groups.danger')">
          <SettingItem icon="reset" danger action :title="t('chat.settings.clear')" @action="asking = 'clear'" />
          <SettingItem icon="trash" danger action :title="t('chat.settings.remove')" @action="asking = 'remove'" />
        </SettingPanel>
      </div>
    </AsyncBlock>
    <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.hint')" @pick="become" />
    <ChoiceSheet v-model:open="presetOpen" :model-value="form.presetId" :title="t('chat.settings.preset')" :options="presets" @update:model-value="save({ presetId: $event })" />
    <MemorySheet v-model:open="memoryOpen" :text="form.memory" :thinking="thinking" @type="type({ memory: $event })" @organize="remember" />
    <ModalDialog v-model:open="confirming" :title="t(`chat.settings.${asking ?? 'clear'}Confirm`)" :message="t('chat.settings.wipeHint')" danger @confirm="wipe(asking === 'remove')" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .page { max-width: 560px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; padding: 4px 0 28px; }
  .hero { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
  .face { margin-bottom: 6px; box-shadow: 0 0 0 4px rgb(var(--line-rgb) / 0.12), 0 0 18px rgb(var(--halo-rgb) / 0.45); }
  h2 { max-width: 100%; font-size: 19px; font-weight: var(--weight-regular); line-height: 1.4; overflow-wrap: anywhere; }
  .hero p { font-size: 12.5px; color: var(--text-soft); }
  .nickname {
    flex: 1 1 0; min-width: 0; height: 38px; padding: 0 14px; border: 1px solid var(--field-border, var(--ghost-border)); border-radius: var(--radius-pill);
    outline: none; background: var(--ghost-bg); font-size: 14px; text-align: end; text-shadow: none;
  }
  .nickname::placeholder { color: inherit; opacity: 0.6; }
}
</style>
