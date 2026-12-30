<script setup lang="ts">
// 一位成員：拍一拍、提及、私聊、角色卡，和他在群裡的暱稱、禁言、移出群聊。聊天室點頭像、群聊資訊點成員都是這一張。
import { computed, ref, watch } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { callMember } from '@/core/prompt'
import { AvatarBlob, BottomSheet, Icon, ModalDialog, TextField, ToggleSwitch, type IconName } from '@/ui'
import type { Member } from '../types'

const open = defineModel<boolean>('open', { required: true })
/** gone：已經離開群聊的，只能看。 */
const props = defineProps<{ member?: Member; gone?: boolean; inRoom?: boolean }>()
const emit = defineEmits<{ poke: [id: string]; mention: [name: string]; change: [id: string, patch: Pick<Member, 'nick' | 'muted'>]; remove: [id: string] }>()
const { t } = useI18n()
const nick = ref('')
const asking = ref(false)
watch(open, (on) => { if (on) nick.value = props.member?.nick ?? '' })
watch(() => props.member?.nick, (now) => { nick.value = now ?? '' })
const acts = computed(() => (props.inRoom && !props.gone ? [{ id: 'poke', icon: 'hand' }, { id: 'mention', icon: 'at' }] as { id: 'poke' | 'mention'; icon: IconName }[] : []))
const links = computed(() => {
  const id = props.member?.id ?? ''
  return [
    { id: 'chat', icon: 'chat', to: featureRoute('chat', 'room', { with: id }) },
    ...(isUsable('character') ? [{ id: 'card', icon: 'card-write', to: featureRoute('character', 'edit', { id }) }] : []),
  ] as { id: string; icon: IconName; to: object }[]
})
function act(id: 'poke' | 'mention'): void {
  const who = props.member
  open.value = false
  if (!who) return
  if (id === 'poke') emit('poke', who.id)
  else emit('mention', callMember(who))
}
function keepNick(): void {
  const now = nick.value.trim().slice(0, 12)
  if (props.member && now !== (props.member.nick ?? '')) emit('change', props.member.id, { nick: now })
}
function remove(): void {
  const who = props.member?.id
  open.value = false
  if (who) emit('remove', who)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="member ? callMember(member) : ''" @update:open="keepNick">
    <div v-if="member" class="member" :data-member="member.id">
      <div class="who">
        <AvatarBlob :seed="member.seed" :asset-id="member.avatarId" :size="64" shape="round" />
        <span class="names"><b>{{ callMember(member) }}</b><small v-if="member.nick">{{ member.name }}</small><small v-if="member.muted">{{ t('chat.group.member.muted') }}</small></span>
      </div>
      <nav>
        <button v-for="a in acts" :key="a.id" type="button" :data-act="a.id" @click="act(a.id)"><Icon :name="a.icon" :size="22" />{{ t(`chat.group.member.${a.id === 'poke' ? 'poke' : 'at'}`) }}</button>
        <RouterLink v-for="l in links" :key="l.id" :to="l.to" :data-go="l.id"><Icon :name="l.icon" :size="22" />{{ t(`chat.group.member.${l.id}`) }}</RouterLink>
      </nav>
      <template v-if="!gone">
        <div data-set="nick" @focusout="keepNick"><TextField v-model="nick" :label="t('chat.group.member.nick')" :placeholder="t('chat.group.member.nickAsk')" @keydown.enter="keepNick" /></div>
        <div class="line"><span>{{ t('chat.group.member.mute') }}</span><ToggleSwitch :model-value="!!member.muted" :label="t('chat.group.member.mute')" @update:model-value="emit('change', member.id, { muted: $event })" /></div>
        <button type="button" class="out" data-act="out" @click="asking = true"><Icon name="user-minus" :size="19" />{{ t('chat.group.member.remove') }}</button>
      </template>
    </div>
    <ModalDialog v-model:open="asking" :title="t('chat.group.member.removeConfirm', { name: member ? callMember(member) : '' })" :message="t('chat.group.member.removeHint')" :confirm-text="t('chat.group.member.remove')" danger @confirm="remove" />
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .member { display: flex; flex-direction: column; gap: 16px; padding-bottom: 12px; }
  .who { display: flex; align-items: center; gap: 16px; }
  .names { min-width: 0; display: flex; flex-direction: column; gap: 3px; overflow-wrap: anywhere; }
  .names b { font-size: 19px; font-weight: 600; }
  small { font-size: 13px; color: var(--text-soft); }
  nav { display: flex; gap: 8px; }
  nav > * { flex: 1; min-width: 0; min-height: 66px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; font-size: 13px; color: inherit; text-decoration: none; border: 1px solid var(--hairline); border-radius: 16px; background: var(--row-bg); }
  nav > :active { transform: scale(0.96); }
  .line { min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 15px; }
  .out { min-height: 46px; display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--danger); font-size: 15px; }
}
</style>
