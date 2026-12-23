<script setup lang="ts">
// 一則動態的全部留言；你留言之後他會回。
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, ChatComposer, EmptyState, showToast } from '@/ui'
import PostCard from '../components/PostCard.vue'
import { timeText } from '../logic/time'
import { spaceRepo, useSpaceFeed } from '../composables/useSpace'

const { t } = useI18n()
const route = useRoute()
const id = String(route.query.id ?? '')
const { data, loading, error, reload, like, addComment } = useSpaceFeed()
const draft = ref('')
/** 正在寫留言的那位。 */
const waiting = ref('')
const post = () => data.value?.posts.find((p) => p.id === id)

async function send(): Promise<void> {
  const text = draft.value.trim()
  if (!text || !post()) return
  draft.value = ''
  const r = await spaceRepo()
  addComment(id, await r.comment(id, text))
  const who = await r.replier(id)
  if (!who) return
  waiting.value = who.name
  try {
    addComment(id, await r.awaitReply(id, who.id))
  } catch (err) {
    console.warn('[space] reply failed', err)
    showToast(t('space.noReply'), 'error')
  } finally {
    waiting.value = ''
  }
}
</script>

<template>
  <AppScreen screen="space-post" feature="space" :title="t('space.postTitle')" back-to="/app/space/home">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="data && !post()" :text="t('space.missing')" />
      <template v-else-if="post()">
        <PostCard :post="post()!" @like="like" />
        <h2 class="label">{{ t('space.commentsN', { n: post()!.comments.length }) }}</h2>
        <ul class="comments">
          <li v-for="c in post()!.comments" :key="c.id" class="c" :data-author="c.author">
            <AvatarBlob :seed="c.who.seed" :asset-id="c.who.avatarId" :size="30" shape="round" />
            <span class="c-body">
              <span class="c-head"><span class="c-name">{{ c.who.name }}</span><span class="c-time">{{ timeText(c) }}</span></span>
              <span class="c-text">{{ c.text }}</span>
            </span>
          </li>
          <li v-if="waiting" class="c waiting">{{ t('space.replying', { name: waiting }) }}</li>
        </ul>
      </template>
    </AsyncBlock>
    <template #bottom>
      <ChatComposer v-model="draft" class="bottom" :placeholder="t('space.commentPh')" :send-label="t('space.send')" @send="send" />
    </template>
  </AppScreen>
</template>

<style scoped>
@layer features {
  .label { font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 2px; opacity: 0.75; margin: 18px 4px 8px; }
  .comments { list-style: none; display: flex; flex-direction: column; gap: 12px; padding: 0 4px; }
  .c { display: flex; gap: 10px; align-items: flex-start; }
  .c-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; padding-bottom: 12px; border-bottom: 1px solid var(--hairline); }
  .c-head { display: flex; justify-content: space-between; gap: 8px; }
  .c-name { font-size: 12.5px; }
  .c[data-author='him'] .c-name { color: var(--accent); }
  .c-time { font-size: 10.5px; opacity: 0.6; }
  .c-text { font-size: 13.5px; line-height: 1.65; }
  .bottom { margin-top: 8px; }
  .waiting { font-size: 12px; opacity: 0.65; padding-left: 40px; }
}
</style>
