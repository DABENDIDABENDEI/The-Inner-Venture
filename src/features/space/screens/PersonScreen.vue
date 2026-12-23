<script setup lang="ts">
// 別人的主頁：封面、簡單的數字、你們說過的話、他的動態。角色可以去聊天、叫他發一則；路人可以關注或不看。
import { useRouter } from 'vue-router'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, EmptyState, GlassButton, Icon, ModalDialog } from '@/ui'
import Face from '../components/Face.vue'
import PostList from '../components/PostList.vue'
import PostMenu from '../components/PostMenu.vue'
import WritingLine from '../components/WritingLine.vue'
import { usePersonPage } from '../composables/usePersonPage'
import { usePostActions } from '../composables/usePostActions'

const { t } = useI18n()
const router = useRouter()
const { space, id, characterId, by, cards, passer, who, posts, talks, stats, cover, busyPosting, urge, follow, blocking } = usePersonPage()
const { loading, error, reload } = space
const actions = usePostActions()
async function block(): Promise<void> {
  await actions.block(id)
  router.back()
}
</script>

<template>
  <AppScreen screen="space-person" feature="space" :title="who?.name ?? t('space.person.title')">
    <AsyncBlock :loading="loading || (!!characterId && !cards)" :error="error" @retry="reload">
      <EmptyState v-if="!who" :text="t('space.person.gone')" />
      <template v-else>
        <section class="top" data-part="space-hero">
          <div class="cover" :style="{ background: cover }" />
          <div class="row"><span class="ava"><Face :who="who" :by="by" :size="68" still /></span><div class="who"><p class="name">{{ who.name }}</p><p v-if="passer?.bio" class="bio">{{ passer.bio }}</p></div></div>
          <p class="stats"><span v-for="(n, key) in stats" :key="key"><b>{{ n }}</b>{{ t(`space.person.${key}`) }}</span></p>
        </section>
        <div class="acts">
          <template v-if="characterId">
            <GlassButton size="sm" data-act="urge" :disabled="busyPosting" @click="urge"><Icon name="eye" :size="16" />{{ t('space.person.urge') }}</GlassButton>
            <RouterLink v-if="isUsable('chat')" class="act" :to="featureRoute('chat', 'room', { with: characterId })"><Icon name="chat" :size="16" />{{ t('space.person.chat') }}</RouterLink>
            <RouterLink v-if="isUsable('his-phone')" class="act" :to="featureRoute('his-phone', 'home', { with: characterId })"><Icon name="phone" :size="16" />{{ t('space.person.phone') }}</RouterLink>
          </template>
          <template v-else-if="passer">
            <GlassButton size="sm" :variant="passer.followed ? 'ghost' : 'pill'" :aria-pressed="!!passer.followed" data-act="follow" @click="follow(!passer.followed)"><Icon :name="passer.followed ? 'check' : 'plus'" :size="16" />{{ t(passer.followed ? 'space.person.followed' : 'space.person.follow') }}</GlassButton>
            <GlassButton size="sm" variant="ghost" @click="blocking = true"><Icon name="eye-off" :size="16" />{{ t('space.menu.block') }}</GlassButton>
          </template>
        </div>
        <WritingLine :names="busyPosting ? [who.name] : []" class="writing" />
        <template v-if="talks.length">
          <h2 class="label">{{ t('space.person.talks') }}</h2>
          <div class="talks"><RouterLink v-for="x in talks" :key="x.comment.id" :to="featureRoute('space', 'post', { id: x.post.id })" class="talk"><Face :who="x.comment.who" :by="x.comment" :size="26" still /><span>{{ x.comment.text }}</span></RouterLink></div>
        </template>
        <h2 class="label">{{ t('space.person.hisPosts') }}</h2>
        <PostList :posts="posts" :space="space" :actions="actions" :empty="t('space.person.empty')" />
      </template>
    </AsyncBlock>
    <PostMenu :actions="actions" />
    <ModalDialog v-model:open="blocking" :title="t('space.menu.blockAsk', { name: who?.name })" :message="t('space.menu.blockHint')" :confirm-text="t('space.menu.block')" @confirm="block" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .cover { height: 104px; border-radius: 24px; border: 1px solid var(--glass-border); box-shadow: var(--glass-shadow); }
  .row { position: relative; display: flex; align-items: flex-end; gap: 12px; margin-top: -30px; padding-inline: 14px; }
  .ava { flex: none; border: 3px solid rgb(var(--ink-rgb) / 0.85); border-radius: 50%; }
  .who { flex: 1; min-width: 0; min-height: 40px; }
  .name { font-size: 17px; letter-spacing: 1px; line-height: 1.4; }
  .bio { font-size: 12.5px; line-height: 1.5; opacity: 0.85; }
  .name, .bio { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stats { display: flex; gap: 18px; padding: 12px 14px 0; font-size: 12px; }
  .stats span { display: flex; align-items: baseline; gap: 4px; }
  .stats b { font-size: 16px; font-weight: var(--weight-regular); }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 4px; }
  .act { height: 34px; display: inline-flex; align-items: center; gap: 6px; padding: 0 14px; border: 1px solid var(--ghost-border); border-radius: var(--radius-pill); background: var(--ghost-bg); font-size: 12px; color: inherit; text-decoration: none; }
  .act:hover { border-color: currentColor; }
  .writing { padding: 8px 4px 0; }
  .label { margin: 16px 4px 10px; font-size: 12px; font-weight: var(--weight-regular); letter-spacing: 2px; opacity: 0.8; }
  .talks { display: flex; flex-direction: column; gap: 6px; }
  .talk { min-height: 44px; display: flex; align-items: center; gap: 10px; padding: 6px 12px; border: 1px solid var(--row-border); border-radius: 16px; background: var(--row-bg); font-size: 13px; color: inherit; text-decoration: none; }
  .talk:hover { border-color: currentColor; }
  .talk span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  @container phone (max-height: 700px) { .cover { height: 76px; } }
}
</style>
