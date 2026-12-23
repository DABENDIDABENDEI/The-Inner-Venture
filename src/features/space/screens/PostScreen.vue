<script setup lang="ts">
// 一則動態和全部留言。點一則留言就是回那個人；你留言之後對方會回。
import { ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, AvatarBlob, ChatComposer, EmptyState, Icon, IdentitySheet } from '@/ui'
import CommentList from '../components/CommentList.vue'
import Face from '../components/Face.vue'
import PostCard from '../components/PostCard.vue'
import PostMenu from '../components/PostMenu.vue'
import { usePostActions } from '../composables/usePostActions'
import { usePostPage } from '../composables/usePostPage'

const { t } = useI18n()
const { id, space, post, draft, target, send, removeComment, become } = usePostPage()
const { home, now, loading, error, reload, writers } = space
const actions = usePostActions()
const choosing = ref(false)
</script>

<template>
  <AppScreen screen="space-post" feature="space" :title="t('space.postTitle')">
    <AsyncBlock :loading="loading" :error="error" @retry="reload">
      <EmptyState v-if="!post" :text="t('space.missing')" />
      <template v-else>
        <PostCard :post="post" :now="now" @like="actions.like(post)" @menu="actions.openMenu(post)" @share="actions.openShare(post)" />
        <p v-if="post.likers?.length" class="likers"><span class="faces"><Face v-for="(l, i) in post.likers.slice(0, 6)" :key="i" :who="l.who" :by="l" :size="24" still /></span>{{ t('space.likedBy', { name: post.likers[0].who.name, n: post.likes }) }}</p>
        <h2 class="label">{{ t('space.commentsN', { n: post.comments.length }) }}</h2>
        <CommentList :comments="post.comments" :writing="writers(id)" :now="now" :target="target?.id" @reply="target = $event" @remove="removeComment" />
        <span ref="end" />
      </template>
    </AsyncBlock>
    <template v-if="post && home" #bottom>
      <button v-if="target" type="button" class="target" :aria-label="t('space.stopReply')" @click="target = undefined"><span>{{ t('space.replyTo', { name: target.who.name }) }}</span><Icon name="close" :size="14" /></button>
      <div class="write">
        <button type="button" class="me" data-role="me" :aria-label="t('space.switchMe', { name: home.me.name })" @click="choosing = true"><AvatarBlob :seed="home.me.seed" :size="38" shape="round" /></button>
        <ChatComposer v-model="draft" class="box" :placeholder="target ? t('space.replyTo', { name: target.who.name }) : t('space.commentPh')" :send-label="t('space.send')" @send="send" />
      </div>
    </template>
    <IdentitySheet v-model:open="choosing" :current="home?.id" :hint="t('space.switchHint')" @pick="become" />
    <PostMenu :actions="actions" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .likers { display: flex; align-items: center; gap: 8px; margin: 12px 4px 0; font-size: 12px; opacity: 0.9; }
  .faces { display: flex; }
  .faces > * + * { margin-inline-start: -8px; }
  .label { font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 2px; opacity: 0.8; margin: 16px 4px 10px; }
  .write { flex: none; display: flex; align-items: center; gap: 8px; margin-top: 8px; }
  .me { flex: none; min-width: 44px; min-height: 44px; display: grid; place-items: center; }
  .box { flex: 1; min-width: 0; }
  .target { flex: none; align-self: flex-start; max-width: 100%; min-height: 32px; display: flex; align-items: center; gap: 6px; margin-top: 8px; padding: 0 12px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 12.5px; }
  .target span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
