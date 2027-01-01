<script setup lang="ts">
// 寫留言。左邊的頭像是你現在的身分，點了換；正在回誰寫在上面。
import { ref } from 'vue'
import { setMe, type Me } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, ChatComposer, Icon, IdentitySheet } from '@/ui'
import type { Comments } from '../composables/useComments'

const props = defineProps<{ comments: Comments }>()
const { space, draft, target, send } = props.comments
const { home } = space
const { t } = useI18n()
const choosing = ref(false)
async function become(next: Me): Promise<void> {
  await setMe(next.id)
  await space.refresh()
}
</script>

<template>
  <div v-if="home" class="write">
    <button v-if="target" type="button" class="target" :aria-label="t('space.stopReply')" @click="target = undefined"><span>{{ t('space.replyTo', { name: target.who.name }) }}</span><Icon name="close" :size="14" /></button>
    <div class="row">
      <button type="button" class="me" data-role="me" :aria-label="t('common.person.now', { name: home.me.name })" @click="choosing = true"><AvatarBlob :seed="home.me.seed" :asset-id="home.me.avatarId" :size="38" shape="round" /></button>
      <ChatComposer v-model="draft" class="box" :placeholder="target ? t('space.replyTo', { name: target.who.name }) : t('space.commentAs', { name: home.me.name })" :send-label="t('space.send')" @send="send" />
    </div>
    <IdentitySheet v-model:open="choosing" :current="home.id" :hint="t('space.switchHint')" @pick="become" />
  </div>
</template>

<style scoped>
@layer features {
  .write { padding-top: 8px; }
  .row { display: flex; align-items: center; gap: 8px; }
  .me { flex: none; min-width: 44px; min-height: 44px; display: grid; place-items: center; }
  .box { flex: 1; min-width: 0; }
  .target { max-width: 100%; min-height: 32px; display: flex; align-items: center; gap: 6px; margin: 0 0 6px 52px; font-size: 13px; }
  .target span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
