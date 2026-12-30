<script setup lang="ts">
// 聊天記錄：搜尋、只看收藏或圖片，點一則回到聊天裡的那一句；右上角匯出成文字檔。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, ChoiceSheet, EmptyState, GlassButton, Icon, SegmentTabs } from '@/ui'
import HistoryRow from '../components/HistoryRow.vue'
import MessagePic from '../components/MessagePic.vue'
import { useHistory } from '../composables/useHistory'

const { t } = useI18n()
const { contact, loading, error, reload, tab, tabs, q, found, shown, more, counts, save, nameOf, faceOf, starredBy, when, jump, back } = useHistory()
const exporting = ref(false)
const empty = computed(() => t(`chat.history.${q.value.trim() ? 'noMatch' : { all: 'none', star: 'noStar', media: 'noMedia' }[tab.value]}`))
const options = computed(() => [
  { id: 'all', label: t('chat.history.exportAll'), sub: t('chat.count.messages', { n: counts.value.all }) },
  ...(counts.value.star ? [{ id: 'star', label: t('chat.history.exportStar'), sub: t('chat.count.messages', { n: counts.value.star }) }] : []),
])
</script>

<template>
  <AppScreen screen="chat-history" feature="chat" :title="t('chat.history.title')" :back-to="back" frost class="history">
    <template #end>
      <button v-if="counts.all" type="button" class="out" data-act="export" :aria-label="t('chat.history.export')" @click="exporting = true"><Icon name="upload" :size="21" /></button>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!contact" :text="t('chat.missing')" />
      <div v-else class="page">
        <label class="search">
          <Icon name="search" :size="18" />
          <input v-model="q" type="search" :placeholder="t('common.search')" :aria-label="t('chat.history.search')">
          <button v-if="q" type="button" class="clear" :aria-label="t('chat.searchClear')" @click="q = ''"><Icon name="close" :size="16" /></button>
        </label>
        <SegmentTabs v-model="tab" :items="tabs" :label="t('chat.history.tabsLabel')" look="line" />
        <EmptyState v-if="!found.length" :text="empty" />
        <div v-else-if="tab === 'media'" class="grid">
          <button v-for="m in shown" :key="m.id" type="button" :data-hit="m.id" :aria-label="`${nameOf(m)} ${when(m)}`" @click="jump(m)"><MessagePic :id="m.imageId" /></button>
        </div>
        <div v-else class="rows">
          <HistoryRow v-for="m in shown" :key="m.id" :message="m" :name="nameOf(m)" :face="faceOf(m)" :time="when(m)" :q="q" :starred="starredBy(m)" @open="jump(m)" />
        </div>
        <GlassButton v-if="shown.length < found.length" variant="ghost" block data-act="more" @click="more">{{ t('chat.history.more') }}</GlassButton>
      </div>
    </AsyncBlock>
    <ChoiceSheet v-model:open="exporting" model-value="" :title="t('chat.history.export')" :hint="t('chat.history.exportHint')" :options="options" @update:model-value="save($event as 'all' | 'star')" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .history { color: var(--text); text-shadow: none; }
  .history :deep([data-back]), .out { width: 44px; height: 44px; display: grid; place-items: center; border: none; background: none; box-shadow: none; color: inherit; }
  .page { max-width: 540px; margin: auto; padding-bottom: 18px; }
  .search { height: 42px; margin: 4px 0 8px; padding: 0 14px; border-radius: 21px; display: flex; align-items: center; gap: 8px; background: var(--info-card, var(--panel-bg)); border: 1px solid var(--hairline); color: var(--text-soft); }
  .search input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; color: var(--text); font: inherit; font-size: 16px; outline: none; }
  .search input::placeholder { color: var(--text-soft); opacity: 1; }
  .search input::-webkit-search-cancel-button { display: none; }
  .search:focus-within { border-color: var(--accent); }
  .clear { width: 40px; height: 40px; margin-inline-end: -12px; flex: none; display: grid; place-items: center; color: inherit; }
  .rows { margin: 8px 0 14px; padding-inline: 16px; background: var(--info-card, var(--panel-bg)); border: 1px solid var(--hairline); border-radius: 19px; }
  .grid { margin: 10px 0 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 6px; }
  .grid button { aspect-ratio: 1; border-radius: 12px; overflow: hidden; background: var(--hairline); }
  .grid img { width: 100%; height: 100%; object-fit: cover; }
}
</style>
