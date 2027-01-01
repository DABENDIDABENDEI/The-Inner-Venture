<script setup lang="ts">
// 對話列表，照 QQ 消息頁的排法：最上面是自己，下面一列一列貼到兩邊；未讀掛在頭像上，置頂的底色深一點。
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { featureRoute } from '@/core/feature'
import { AppScreen, AsyncBlock, AvatarBlob, CountBadge, EmptyState, Icon, IdentitySheet, ListRow } from '@/ui'
import ChatFace from '../components/ChatFace.vue'
import NewChatSheet from '../components/NewChatSheet.vue'
import { useThreadList } from '../composables/useThreadList'

const { t } = useI18n()
const { list, q, loading, error, reload, preview, when, ready, me, mask, become } = useThreadList()
const creating = ref(false)
const choosing = ref(false)
</script>

<template>
  <AppScreen screen="chat-list" feature="chat" class="page" :title="ready ? me?.name ?? t('chat.title') : ''" back-to="/" bleed frost>
    <template v-if="me" #lead>
      <button type="button" class="me" data-role="me" :aria-label="t('chat.me.open', { name: me.name })" @click="choosing = true"><AvatarBlob :seed="me.seed" :asset-id="me.avatarId" :size="38" shape="round" /></button>
    </template>
    <template v-if="me" #sub><span class="online"><i class="dot" aria-hidden="true" />{{ t('chat.status.online') }}</span></template>
    <template #end>
      <button type="button" class="add" data-part="button" :aria-label="t('chat.new')" @click="creating = true"><Icon name="plus" :size="26" /></button>
    </template>
    <label class="search">
      <Icon name="search" :size="18" />
      <input v-model="q" type="search" :placeholder="t('common.search')" :aria-label="t('chat.search')">
      <button v-if="q" type="button" class="clear" :aria-label="t('chat.searchClear')" @click="q = ''"><Icon name="close" :size="16" /></button>
    </label>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!list.length" :text="q ? undefined : t('chat.none')" />
      <div class="list">
        <ListRow
          v-for="th in list" :key="th.contact.id" :as="RouterLink" :to="featureRoute('chat', 'room', { id: th.contact.id })" class="thread"
          :title="th.contact.name" :subtitle="preview(th)" :state="th.unread ? 'highlight' : 'normal'" :data-pinned="th.contact.pinned || undefined"
        >
          <template #lead>
            <ChatFace :face="th.contact" :size="54" />
            <CountBadge :count="th.unread" :label="t('chat.unread', { n: th.unread })" class="unread" />
            <span v-if="mask(th)" class="mask" role="img" :aria-label="t('chat.me.as', { name: mask(th)!.name })"><AvatarBlob :seed="mask(th)!.seed" :asset-id="mask(th)!.avatarId" :size="22" shape="round" /></span>
          </template>
          <template #trail><span class="time">{{ when(th) }}</span><span v-if="th.contact.pinned" class="sr">{{ t('chat.settings.pinned') }}</span></template>
        </ListRow>
      </div>
    </AsyncBlock>
    <NewChatSheet v-model:open="creating" />
    <IdentitySheet v-model:open="choosing" :current="me?.id" :hint="t('chat.me.listHint')" @pick="become" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  /* 桌布照樣看得到，只蓋一層淡淡的顏色，字才清楚。不模糊，捲動也比較省。 */
  .page.page { background: none; text-shadow: var(--text-shadow); --frost-blur: none; --frost-bg: var(--veil-bg); }
  .page :deep(.mid) { justify-content: flex-start; gap: 10px; }
  .page :deep(.title) { font-size: 17px; letter-spacing: 0.5px; }
  .me, .add { position: relative; flex: none; display: grid; place-items: center; color: inherit; border-radius: 50%; }
  .me::after { content: ''; position: absolute; inset: -4px; }
  .me :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .add { width: 44px; height: 44px; margin-inline-end: -4px; }
  .online { display: flex; align-items: center; gap: 5px; }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ok); }
  .search { height: 38px; margin: 4px var(--edge) 12px; padding: 0 14px; border-radius: 19px; display: flex; align-items: center; justify-content: center; gap: 8px; background: var(--row-bg); border: 1px solid var(--row-border); color: var(--text-soft); }
  .search input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; color: var(--text); font: inherit; font-size: 15px; outline: none; }
  .search input::placeholder { color: var(--text-soft); opacity: 1; }
  /* 還沒打字時放中間。 */
  .search:has(input:placeholder-shown):not(:focus-within) input { flex: none; width: 2.4em; }
  .search:lang(en):has(input:placeholder-shown):not(:focus-within) input { width: 3.6em; }
  .search input::-webkit-search-cancel-button { display: none; }
  .clear { width: 36px; height: 36px; margin-inline-end: -10px; flex: none; display: grid; place-items: center; color: inherit; }
  .list { display: flex; flex-direction: column; }
  .thread.thread { min-height: 78px; padding: 12px var(--edge); border: 0; border-radius: 0; background: none; box-shadow: none; color: inherit; text-decoration: none; }
  /* 時間只佔第一行，最後一句可以寫到右邊。 */
  .thread.thread { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-content: center; gap: 3px 14px; }
  .thread :deep(.lead) { grid-row: 1 / 3; align-self: center; }
  .thread :deep(.main) { display: contents; }
  .thread :deep(.sub) { grid-area: 2 / 2 / 3 / 4; }
  .thread :deep(.trail) { grid-area: 1 / 3; align-self: center; }
  .thread[data-pinned] { background: var(--row-bg); }
  .thread:active { background: var(--unread-bg); }
  .thread :deep(.lead > [data-part='avatar']) { border: 0; box-shadow: none; }
  .thread :deep(.title) { font-size: 17px; }
  .thread :deep(.sub) { font-size: 14px; color: var(--text-soft); opacity: 1; }
  .time { font-size: 12.5px; line-height: 1.5; color: var(--text-soft); }
  .unread { position: absolute; top: -4px; left: 38px; }
  .mask { position: absolute; right: -4px; bottom: -4px; border-radius: 50%; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
}
</style>
