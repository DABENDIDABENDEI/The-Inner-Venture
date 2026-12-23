<script setup lang="ts">
// 動態的「⋯」：能做的事照是誰發的列出來，連同刪除和不看的確認。
import { computed, toRefs } from 'vue'
import { isUsable } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { BottomSheet, CompanionSheet, Icon, ModalDialog, type IconName } from '@/ui'
import type { PostActions } from '../composables/usePostActions'

const props = defineProps<{ actions: PostActions }>()
const { t } = useI18n()
const { target, menu, sharing, removing, blocking, pin, remove, block, call, shareTo } = props.actions
const { actions } = toRefs(props)
interface Item { id: string; icon: IconName; run: () => void }
const swap = (to: typeof sharing) => () => { menu.value = false; to.value = true }
const items = computed<Item[]>(() => {
  const p = actions.value.target.value
  if (!p) return []
  return [
    ...(isUsable('chat') ? [{ id: 'share', icon: 'chat', run: swap(sharing) } as const] : []),
    { id: 'call', icon: 'users', run: () => void call() },
    ...(p.author === 'me' ? [{ id: p.pinned ? 'unpin' : 'pin', icon: 'star', run: () => void pin() } as const] : []),
    ...(p.author === 'passer' ? [{ id: 'block', icon: 'eye-off', run: swap(blocking) } as const] : []),
    { id: 'remove', icon: 'trash', run: swap(removing) },
  ]
})
</script>

<template>
  <BottomSheet v-model:open="menu" :title="t('space.menu.title')">
    <div class="menu">
      <button v-for="x in items" :key="x.id" type="button" class="item" :data-act="x.id" @click="x.run()"><Icon :name="x.icon" :size="20" /><span class="main"><span>{{ t(`space.menu.${x.id}`) }}</span><small v-if="x.id === 'share' || x.id === 'call'">{{ t(`space.menu.${x.id}Hint`) }}</small></span></button>
    </div>
  </BottomSheet>
  <CompanionSheet v-model:open="sharing" place="space-share" :title="t('space.menu.share')" @pick="shareTo" />
  <ModalDialog v-model:open="removing" :title="t('space.menu.removeAsk')" :message="t('space.menu.removeHint')" :confirm-text="t('space.menu.remove')" danger @confirm="remove" />
  <ModalDialog v-model:open="blocking" :title="t('space.menu.blockAsk', { name: target?.who.name })" :message="t('space.menu.blockHint')" :confirm-text="t('space.menu.block')" @confirm="block(target!.passerId!)" />
</template>

<style scoped>
@layer features {
  .menu { display: flex; flex-direction: column; padding-bottom: 8px; }
  .item { min-height: 56px; display: flex; align-items: center; gap: 14px; padding: 8px 4px; border-bottom: 1px solid var(--hairline); font-size: 14.5px; text-align: start; }
  .item:last-child { border-bottom: 0; }
  .item:hover { color: var(--accent); }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  small { font-size: 12px; opacity: 0.8; }
}
</style>
