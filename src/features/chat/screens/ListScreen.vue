<script setup lang="ts">
// 對話列表：置頂的他、其他聊天，未讀數字。
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { on } from '@/core/events'
import { useI18n } from '@/core/i18n'
import { featureRoute, loadRepo, useRepoQuery } from '@/core/feature'
import { callMe, listMe, type Me } from '@/core/identity'
import { AppScreen, AsyncBlock, AvatarBlob, CountBadge, GlassButton, EmptyState, Icon, ListRow } from '@/ui'
import { fillNames } from '@/core/prompt'
import NewChatSheet from '../components/NewChatSheet.vue'
import type { ChatRepo } from '../data/repo'
import { barOf } from '../data/statusBar'
import { listTime } from '../logic/bubbles'
import { live } from '../logic/engine'
import { typingLine } from '../logic/statusBar'
import type { ChatThread } from '../types'

const { t } = useI18n()
const { data, loading, error, reload } = useRepoQuery('chat', (r: ChatRepo) => r.listThreads())
const q = ref('')
const creating = ref(false)
const words = computed(() => ({ today: t('chat.today'), yesterday: t('chat.yesterday') }))
const list = computed(() => {
  const word = q.value.trim().toLowerCase()
  return (data.value ?? []).filter((x) => !word || `${x.contact.name}\n${x.last?.text ?? ''}`.toLowerCase().includes(word))
})
const people = shallowRef<Me[]>([])
const current = ref('')
function preview({ contact, last }: ChatThread): string {
  const now = live[contact.id]
  if (now) return fillNames(typingLine(barOf(contact), now.roll, t('chat.typingNow')), { char: contact.name, user: callMe(people.value.find((p) => p.id === contact.personaId) ?? people.value.find((p) => p.id === current.value)) })
  return [last?.image ? t('chat.image') : '', last?.text].filter(Boolean).join(' ') || t('chat.noMessages')
}
/** 用別的身分聊的那幾段，在他的頭像角落放上那個你，才分得出來。 */
const faces = computed(() => people.value.filter((p) => p.id !== current.value))
onMounted(async () => {
  const { items, activeId } = await listMe().catch(() => ({ items: [], activeId: '' }))
  people.value = items
  current.value = activeId ?? ''
})
const mask = ({ contact }: ChatThread): Me | undefined => faces.value.find((p) => p.id === contact.personaId)
const when = ({ last }: ChatThread): string => (last ? listTime(last.at, words.value) : '')
// 他在別的畫面回覆時，列表也跟著更新。
onUnmounted(on('chat:changed', async () => {
  try { data.value = await (await loadRepo<ChatRepo>('chat')).listThreads() } catch { /* 下次打開會再讀 */ }
}))
</script>

<template>
  <AppScreen screen="chat-list" feature="chat" :title="t('chat.title')" back-to="/">
    <template #end>
      <GlassButton variant="round" :aria-label="t('chat.new')" @click="creating = true"><Icon name="plus" /></GlassButton>
    </template>
    <label class="search">
      <Icon name="search" :size="18" />
      <input v-model="q" type="search" :placeholder="t('chat.search')" :aria-label="t('chat.search')">
    </label>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!list.length" :text="q ? undefined : t('chat.none')" />
      <div class="list">
        <RouterLink v-for="th in list" :key="th.contact.id" :to="featureRoute('chat', 'room', { id: th.contact.id })" class="link">
          <ListRow :title="th.contact.name" :subtitle="preview(th)" :state="th.unread ? 'highlight' : 'normal'">
            <template #lead>
              <AvatarBlob :seed="th.contact.seed" :asset-id="th.contact.avatarId" :size="48" />
              <span v-if="mask(th)" class="mask" role="img" :aria-label="t('chat.me.as', { name: mask(th)!.name })"><AvatarBlob :seed="mask(th)!.seed" :asset-id="mask(th)!.avatarId" :size="22" shape="round" /></span>
            </template>
            <template #trail>
              <span class="trail">
                <span class="time">{{ when(th) }}</span>
                <span class="tags">
                  <Icon v-if="th.contact.pinned" name="star" :size="12" class="pin" />
                  <CountBadge :count="th.unread" :label="t('chat.unread', { n: th.unread })" />
                </span>
              </span>
            </template>
          </ListRow>
        </RouterLink>
      </div>
    </AsyncBlock>
    <NewChatSheet v-model:open="creating" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .mask { position: absolute; right: -5px; bottom: -5px; border-radius: 50%; }
  .search {
    height: 44px; padding: 0 14px; border-radius: 22px; display: flex; align-items: center; gap: 8px; margin-bottom: 14px;
    border: 1px solid var(--glass-border); background: var(--glass-bg); box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .search input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; color: inherit; font: inherit; font-size: 14px; outline: none; }
  .list { display: flex; flex-direction: column; gap: var(--space-3); }
  .link { color: inherit; text-decoration: none; }
  .trail { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
  .time { font-size: 12px; opacity: 0.9; }
  .tags { display: flex; align-items: center; gap: 6px; min-height: 18px; }
  .pin { color: var(--accent); }
}
</style>
