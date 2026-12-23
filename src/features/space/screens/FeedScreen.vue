<script setup lang="ts">
// 空間：打開先看大家的動態，再來是路人的廣場和我的主頁。右上角是動靜，右下角發動態。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, CountBadge, GlassButton, Icon, IdentitySheet, SegmentTabs } from '@/ui'
import ComposeSheet from '../components/ComposeSheet.vue'
import FloatBits from '../components/FloatBits.vue'
import MyHome from '../components/MyHome.vue'
import NewsSheet from '../components/NewsSheet.vue'
import PeopleRow from '../components/PeopleRow.vue'
import PostList from '../components/PostList.vue'
import LongSheet from '../components/LongSheet.vue'
import PostMenu from '../components/PostMenu.vue'
import SquareBar from '../components/SquareBar.vue'
import { useFeedPage, useNews, usePublish } from '../composables/useFeedPage'
import { usePostActions } from '../composables/usePostActions'

const { t } = useI18n()
const page = useFeedPage()
const { space, tab, tabs, mine, shown, fresh, show, topic, topics, people, coming } = page
const { home, now, loading, error, reload } = space
const { open: newsOpen, news, unread, fresh: freshNews } = useNews(page)
const { composing, publish, become } = usePublish(page)
const actions = usePostActions()
const choosing = ref(false)
const top = ref<HTMLElement>()
function showNew(): void {
  show()
  top.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}
</script>

<template>
  <AppScreen screen="space" feature="space" :title="t('space.title')" back-to="/" bleed>
    <template #end>
      <GlassButton variant="round" class="bell" :aria-label="unread.length ? t('space.news.unread', { n: unread.length }) : t('space.news.title')" @click="newsOpen = true"><Icon name="bell" /><CountBadge :count="unread.length" class="dot" /></GlassButton>
    </template>
    <template #top><SegmentTabs v-model="tab" :items="tabs" :label="t('space.tabsLabel')" look="line" class="tabs" /></template>
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <LongSheet v-if="home">
        <span ref="top" />
        <PeopleRow v-if="tab === 'feed'" :people="people" :me="home.me" @compose="composing = true" />
        <SquareBar v-else-if="tab === 'square'" v-model:topic="topic" :waiting="coming" :topics="topics" @came="show" />
        <MyHome v-if="tab === 'me'" :home="home" :posts="mine" :space="space" :actions="actions" @switch="choosing = true" />
        <PostList v-else :key="tab" :posts="shown" :space="space" :actions="actions" :empty="t(`space.empty.${tab}`)" />
      </LongSheet>
    </AsyncBlock>
    <FloatBits :fresh="fresh" @compose="composing = true" @show="showNew" />
    <ComposeSheet v-model:open="composing" :me="home?.me" @publish="publish" @switch="choosing = true" />
    <IdentitySheet v-model:open="choosing" :current="home?.id" :hint="t('space.switchHint')" @pick="become" />
    <NewsSheet v-model:open="newsOpen" :news="news" :fresh="freshNews" :now="now" />
    <PostMenu :actions="actions" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .bell { position: relative; }
  .dot { position: absolute; right: -4px; top: -4px; }
  .tabs { width: 100%; max-width: 620px; margin: 6px auto -12px; }
}
</style>
