<script setup lang="ts">
// 空間：我的主頁、他們的動態、路人的廣場。右上角是動靜和發動態。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, CountBadge, GlassButton, GlassCard, Icon, IdentitySheet, SegmentTabs } from '@/ui'
import ComposeSheet from '../components/ComposeSheet.vue'
import HomeCover from '../components/HomeCover.vue'
import HomeSheet from '../components/HomeSheet.vue'
import NewsSheet from '../components/NewsSheet.vue'
import PeopleRow from '../components/PeopleRow.vue'
import PostList from '../components/PostList.vue'
import PostMenu from '../components/PostMenu.vue'
import SquareBar from '../components/SquareBar.vue'
import VisitorSheet from '../components/VisitorSheet.vue'
import { useFeedPage, useNews, usePublish } from '../composables/useFeedPage'
import { usePostActions } from '../composables/usePostActions'

const { t } = useI18n()
const page = useFeedPage()
const { space, tab, tabs, mine, shown, people, coming } = page
const { home, now, loading, error, reload } = space
const { open: newsOpen, news, unread, fresh } = useNews(page)
const { composing, publish, become } = usePublish(page)
const actions = usePostActions()
const choosing = ref(false)
const editing = ref(false)
const visitors = ref(false)
</script>

<template>
  <AppScreen screen="space" feature="space" :title="t('space.title')" back-to="/">
    <template #end>
      <div class="actions">
        <GlassButton variant="round" class="bell" :aria-label="unread.length ? t('space.news.unread', { n: unread.length }) : t('space.news.title')" @click="newsOpen = true"><Icon name="bell" /><CountBadge :count="unread.length" class="dot" /></GlassButton>
        <GlassButton variant="round" :aria-label="t('space.compose')" @click="composing = true"><Icon name="edit" /></GlassButton>
      </div>
    </template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <template v-if="home">
        <SegmentTabs v-model="tab" :items="tabs" :label="t('space.tabsLabel')" class="tabs" />
        <template v-if="tab === 'me'">
          <HomeCover :home="home" :posts="mine" :now="now" @switch="choosing = true" @edit="editing = true" @visitors="visitors = true" />
          <GlassCard as="button" radius="card" pad="8px 12px" class="compose" @click="composing = true">
            <AvatarBlob :seed="home.me.seed" :size="30" shape="round" />
            <span class="ph">{{ t('space.placeholder') }}</span>
            <Icon name="photo" :size="18" class="ph-icon" />
          </GlassCard>
        </template>
        <PeopleRow v-else-if="tab === 'him'" :people="people" />
        <SquareBar v-else :waiting="coming" />
        <PostList :posts="shown" :space="space" :actions="actions" :empty="t(`space.empty.${tab}`)" />
      </template>
    </AsyncBlock>
    <ComposeSheet v-model:open="composing" :me="home?.me" @publish="publish" @switch="choosing = true" />
    <IdentitySheet v-model:open="choosing" :current="home?.id" :hint="t('space.switchHint')" @pick="become" />
    <template v-if="home">
      <HomeSheet v-model:open="editing" :home="home" />
      <VisitorSheet v-model:open="visitors" :home="home" :now="now" />
    </template>
    <NewsSheet v-model:open="newsOpen" :news="news" :fresh="fresh" :now="now" />
    <PostMenu :actions="actions" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .actions { display: flex; gap: 8px; }
  .bell { position: relative; }
  .dot { position: absolute; right: -4px; top: -4px; }
  .tabs { margin-bottom: 12px; }
  .compose { width: 100%; display: flex; align-items: center; gap: 10px; margin-bottom: 14px; text-align: start; color: inherit; }
  .ph { flex: 1; font-size: 13px; color: var(--text-faint); }
  .ph-icon { opacity: 0.7; }
}
</style>
