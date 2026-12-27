<script setup lang="ts">
// 聊天裝扮：上面是預覽，下面挑字體大小、氣泡、頭像框、背景。保存時選只有這段對話，還是所有對話。
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, ChoiceSheet, EmptyState, SegmentTabs, UnsavedDialog, showToast, useLeaveGuard } from '@/ui'
import ChatBackdrop from '../components/ChatBackdrop.vue'
import LookMine from '../components/LookMine.vue'
import LookOptions, { type Kind } from '../components/LookOptions.vue'
import LookPreview from '../components/LookPreview.vue'
import LookSizer from '../components/LookSizer.vue'
import { useLookDraft, type Scope } from '../composables/useLookDraft'
import { lookVars, MINE, NEW_BUBBLE, NEW_FRAME, type Side } from '../looks'

const { t } = useI18n()
const router = useRouter()
const id = String(useRoute().query.id ?? '')
const { look, own, contact, me, loading, error, dirty, load, keep, usePhoto, save } = useLookDraft(id)
const { asking, discard } = useLeaveGuard(() => dirty.value)
const tab = ref<'size' | Kind>('size')
const tabs = computed(() => (['size', 'bubble', 'frame', 'backdrop'] as const).map((k) => ({ id: k, label: t(`chat.look.tabs.${k}`) })))
const side = ref<Side>('me')
const sides = computed(() => (['me', 'him'] as const).map((s) => ({ id: s, label: t(`chat.look.side.${s}`) })))
/** 正在編輯自訂的氣泡或頭像框。換分頁、換人時回到款式。 */
const editing = ref(false)
watch([tab, side], () => { editing.value = false })
type Picked = { id: string; release: () => void }
function photo({ id: photoId, release }: Picked): void {
  keep(release)
  usePhoto(photoId)
}
function make(picked?: Picked): void {
  const [s, v] = [side.value, look.value]
  if (picked) keep(picked.release)
  look.value = picked
    ? { ...v, myFrame: { ...v.myFrame, [s]: { ...NEW_FRAME, imageId: picked.id } }, frame: { ...v.frame, [s]: MINE } }
    : { ...v, myBubble: { ...v.myBubble, [s]: { ...NEW_BUBBLE } }, bubble: { ...v.bubble, [s]: MINE } }
  editing.value = true
}
const choosing = ref(false)
const scopes = computed(() => (['one', 'all', ...(own.value ? ['follow' as const] : [])] as const).map((s) => ({ id: s, label: t(`chat.look.scope.${s}`), sub: t(`chat.look.scope.${s}Hint`) })))

async function apply(scope: string): Promise<void> {
  try {
    await save(scope as Scope)
    showToast(t('chat.look.saved'))
    if (window.history.state?.back) router.back()
    else await router.replace(featureRoute('chat', 'room', { id }))
  } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <AppScreen screen="chat-look" feature="chat" :title="t('chat.look.title')" help="" :scroll="false" bleed :back-to="`/app/chat/room?id=${encodeURIComponent(id)}`" :style="lookVars(look)" :data-backdrop="look.backdrop">
    <template #end><div v-if="contact" class="actions"><button type="button" class="save" @click="choosing = true">{{ t('common.save') }}</button></div></template>
    <template #top><ChatBackdrop :look="look" /></template>
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <EmptyState v-if="!contact" :text="t('chat.missing')" />
      <LookPreview v-else :sizing="tab === 'size'" :look="look" :me="me" :him="contact" />
    </AsyncBlock>
    <template #bottom>
      <div v-if="contact" class="bottom">
        <SegmentTabs v-model="tab" look="line" :items="tabs" :label="t('chat.look.title')" />
        <div class="panel" role="tabpanel" :aria-label="t(`chat.look.tabs.${tab}`)">
          <LookSizer v-if="tab === 'size'" v-model="look.size" />
          <template v-else>
            <SegmentTabs v-if="tab !== 'backdrop' && !editing" v-model="side" :items="sides" :label="t('chat.look.side.label')" class="sides" />
            <LookMine v-if="editing && tab !== 'backdrop'" v-model="look" :kind="tab" :side="side" @back="editing = false" @keep="keep" />
            <LookOptions v-else v-model="look" :kind="tab" :side="side" :face="side === 'me' ? me : contact" @photo="photo" @make="make" @edit="editing = true" />
          </template>
        </div>
      </div>
    </template>
    <ChoiceSheet v-model:open="choosing" model-value="" :title="t('chat.look.scope.title')" :options="scopes" @update:model-value="apply" />
    <UnsavedDialog v-model:open="asking" @save="choosing = true" @discard="discard" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .actions { display: flex; }
  .save { min-width: 56px; min-height: 44px; font-size: 16px; color: var(--accent); font-weight: var(--weight-medium); }
  .bottom { border-top: 1px solid var(--hairline); }
  .panel { height: min(254px, 38vh); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; padding-top: 8px; }
  .panel::-webkit-scrollbar { display: none; }
  .bottom :deep(.line .tab) { padding: 0; letter-spacing: 0; white-space: nowrap; }
  .sides { justify-content: center; }
}
</style>
