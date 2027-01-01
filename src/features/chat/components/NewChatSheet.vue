<script setup lang="ts">
// 開新對話：選一張角色卡；有好幾句開場白時再選一句。也可以選好幾位，發起群聊。
import { computed, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, isUsable, loadRepo } from '@/core/feature'
import { listPeople, type Person } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, BottomSheet, EmptyState, FEW, GlassButton, Icon, PeopleBar, showToast, usePeople } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { greetingsOf } from '../logic/cards'
import { LEAST } from '../logic/group'
import PickMembers from './PickMembers.vue'

const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const router = useRouter()
const cards = shallowRef<Person[]>([])
const find = usePeople(() => cards.value)
const card = shallowRef<Person>()
const greetings = ref<string[]>([])
const busy = ref(false)
const grouping = ref(false)
const title = computed(() => (card.value ? t('chat.pickGreeting') : t('chat.pickCard')))
watch(open, async (on) => {
  if (!on) return
  card.value = undefined
  find.clear()
  cards.value = await listPeople().catch(() => [])
})

async function start(characterId: string, greeting = ''): Promise<void> {
  if (busy.value) return
  busy.value = true
  try {
    const id = await (await loadRepo<ChatRepo>('chat')).create({ characterId, greeting })
    open.value = false
    await router.push(featureRoute('chat', 'room', { id }))
  } catch { showToast(t('common.error'), 'error') } finally { busy.value = false }
}
/** 群聊建好後，請成員先開口。 */
async function gather(members: string[], name: string): Promise<void> {
  if (busy.value) return
  busy.value = true
  try {
    const id = await (await loadRepo<ChatRepo>('chat')).createGroup({ members, name })
    grouping.value = false
    await router.push(featureRoute('chat', 'room', { id, ask: '1' }))
  } catch { showToast(t('common.error'), 'error') } finally { busy.value = false }
}
function toGroup(): void {
  open.value = false
  grouping.value = true
}
async function choose(c: Person): Promise<void> {
  greetings.value = await greetingsOf(c.id).catch(() => [])
  if (greetings.value.length < 2) return start(c.id, greetings.value[0])
  card.value = c
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <div v-if="card" class="greets">
      <button v-for="(g, i) in greetings" :key="i" type="button" class="greet" :disabled="busy" @click="start(card.id, g)">{{ g }}</button>
      <GlassButton variant="ghost" :disabled="busy" @click="start(card.id)">{{ t('chat.noGreeting') }}</GlassButton>
    </div>
    <EmptyState v-else-if="!cards.length" :text="t('chat.noCards')">
      <RouterLink v-if="isUsable('character')" :to="featureRoute('character', 'edit')">{{ t('chat.writeCard') }}</RouterLink>
    </EmptyState>
    <template v-else>
      <button v-if="cards.length >= LEAST" type="button" class="together" data-act="group" @click="toGroup"><span class="ic"><Icon name="users" :size="22" /></span>{{ t('chat.group.start') }}<Icon name="forward" :size="17" class="go" /></button>
      <PeopleBar v-if="cards.length > FEW" :find="find" />
      <EmptyState v-if="!find.shown.length" :text="t('common.find.none')" />
      <div class="grid">
        <button v-for="c in find.shown" :key="c.id" type="button" class="who" :disabled="busy" :data-character="c.id" @click="choose(c)">
          <AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="58" shape="round" /><span>{{ c.name }}</span>
        </button>
      </div>
    </template>
  </BottomSheet>
  <PickMembers v-model:open="grouping" :least="LEAST" naming :busy="busy" @done="gather" />
</template>

<style scoped>
@layer features {
  .together { width: 100%; min-height: 60px; margin: 2px 0 18px; padding: 8px 14px 8px 10px; display: flex; align-items: center; gap: 12px; text-align: start; font-size: 15px; border: 1px solid var(--row-border); border-radius: 18px; background: var(--row-bg); }
  .together:hover { border-color: currentColor; }
  .ic { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 50%; background: var(--accent-soft); }
  .go { margin-inline-start: auto; color: var(--text-soft); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 16px 8px; padding: 6px 0 14px; }
  .who { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 13.5px; }
  .who span:last-child { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .greets { display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px; }
  .greet { padding: 12px 14px; text-align: start; font-size: 14px; line-height: 1.7; white-space: pre-wrap; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
  .greet:hover { border-color: currentColor; }
}
</style>
