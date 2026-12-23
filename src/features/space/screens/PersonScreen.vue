<script setup lang="ts">
// 別人的主頁：封面、簡單的數字、你們說過的話、他的動態。角色可以去聊天、叫他發一則；路人可以關注或不看。
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { readSetting } from '@/core/storage'
import { AppScreen, AsyncBlock, EmptyState, GlassButton, Icon, ModalDialog } from '@/ui'
import Face from '../components/Face.vue'
import PostGrid from '../components/PostGrid.vue'
import PostList from '../components/PostList.vue'
import LongSheet from '../components/LongSheet.vue'
import PostMenu from '../components/PostMenu.vue'
import ProfileHead from '../components/ProfileHead.vue'
import ViewSwitch from '../components/ViewSwitch.vue'
import WritingLine from '../components/WritingLine.vue'
import { usePersonPage } from '../composables/usePersonPage'
import { usePostActions } from '../composables/usePostActions'

const { t } = useI18n()
const router = useRouter()
const { space, id, characterId, by, cards, passer, who, posts, talks, stats, cover, busyPosting, urge, follow, blocking } = usePersonPage()
const { loading, error, reload } = space
const actions = usePostActions()
const view = ref(readSetting<'grid' | 'list'>('space.view.person', 'list'))
async function block(): Promise<void> {
  await actions.block(id)
  router.back()
}
</script>

<template>
  <AppScreen screen="space-person" feature="space" :title="who?.name ?? t('space.person.title')" bleed>
    <AsyncBlock :loading="loading || (!!characterId && !cards)" :error="error" @retry="reload">
      <EmptyState v-if="!who" :text="t('space.person.gone')" />
      <LongSheet v-else class="sheet">
        <ProfileHead :name="who.name" :cover="cover" :stats="stats">
          <template #avatar><Face :who="who" :by="by" :size="84" still /></template>
          <template #actions>
            <GlassButton v-if="characterId" data-act="urge" :disabled="busyPosting" @click="urge"><Icon name="eye" :size="16" />{{ t('space.person.urge') }}</GlassButton>
            <template v-else-if="passer">
              <GlassButton variant="round" class="hide" :aria-label="t('space.menu.block')" @click="blocking = true"><Icon name="eye-off" :size="18" /></GlassButton>
              <GlassButton :variant="passer.followed ? 'ghost' : 'pill'" :aria-pressed="!!passer.followed" data-act="follow" @click="follow(!passer.followed)"><Icon :name="passer.followed ? 'check' : 'plus'" :size="16" />{{ t(passer.followed ? 'space.person.followed' : 'space.person.follow') }}</GlassButton>
            </template>
          </template>
          <template v-if="passer?.bio" #bio><p class="bio">{{ passer.bio }}</p></template>
        </ProfileHead>
        <div v-if="characterId" class="links">
          <RouterLink v-if="isUsable('chat')" class="act" :to="featureRoute('chat', 'room', { with: characterId })"><Icon name="chat" :size="17" />{{ t('space.person.chat') }}</RouterLink>
          <RouterLink v-if="isUsable('his-phone')" class="act" :to="featureRoute('his-phone', 'home', { with: characterId })"><Icon name="phone" :size="17" />{{ t('space.person.phone') }}</RouterLink>
        </div>
        <WritingLine :names="busyPosting ? [who.name] : []" class="writing" />
        <section v-if="talks.length" class="talks">
          <h2 class="label">{{ t('space.person.talks') }}</h2>
          <RouterLink v-for="x in talks" :key="x.comment.id" :to="featureRoute('space', 'post', { id: x.post.id })" class="talk"><Face :who="x.comment.who" :by="x.comment" :size="24" still /><span>{{ x.comment.text }}</span></RouterLink>
        </section>
        <ViewSwitch v-model="view" place="person" />
        <PostGrid v-if="view === 'grid' && posts.length" :posts="posts" />
        <PostList v-else :posts="posts" :space="space" :actions="actions" :empty="t('space.person.empty')" />
      </LongSheet>
    </AsyncBlock>
    <PostMenu :actions="actions" />
    <ModalDialog v-model:open="blocking" :title="t('space.menu.blockAsk', { name: who?.name })" :message="t('space.menu.blockHint')" :confirm-text="t('space.menu.block')" @confirm="block" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .sheet { padding-bottom: 24px; }
  .bio { font-size: 14.5px; line-height: 1.6; opacity: 0.88; overflow-wrap: anywhere; }
  .hide { width: 40px; height: 40px; }
  .links { display: flex; gap: 8px; padding: 0 16px 14px; }
  .act { flex: 1; height: 42px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; border: 1px solid var(--ghost-border); border-radius: 14px; background: var(--ghost-bg); font-size: 13.5px; color: inherit; text-decoration: none; }
  .act:hover { border-color: currentColor; }
  .writing { padding: 0 16px 12px; }
  .talks { padding: 4px 16px 12px; }
  .label { margin-bottom: 4px; font-size: 12.5px; font-weight: var(--weight-regular); letter-spacing: 1px; opacity: 0.75; }
  .talk { min-height: 40px; display: flex; align-items: center; gap: 10px; font-size: 14px; color: inherit; text-decoration: none; }
  .talk span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .talk:hover { color: var(--accent); }
}
</style>
