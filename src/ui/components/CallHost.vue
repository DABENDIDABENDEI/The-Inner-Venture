<script setup lang="ts">
// 來電卡和縮小的通話。不管在哪個 App 都看得到。
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/core/i18n'
import { callCard, clockOf } from '../call'
import { useSeconds } from '../composables/useSeconds'
import AvatarBlob from './AvatarBlob.vue'
import Icon from './Icon.vue'

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const card = callCard
const seconds = useSeconds(() => card.value?.since)
const away = computed(() => !!card.value && router.resolve(card.value.to).fullPath !== route.fullPath)
function accept(): void {
  const to = card.value?.to
  card.value?.accept()
  if (to) void router.push(to)
}
</script>

<template>
  <div class="host" data-part="call-host">
    <Transition name="drop">
      <section v-if="card?.ringing" class="card" role="alertdialog" :aria-label="t('common.call.incoming', { name: card.name })">
        <span class="face"><i /><i /><AvatarBlob :seed="card.seed" :asset-id="card.avatarId" :size="46" shape="round" /></span>
        <span class="words"><b>{{ card.name }}</b><span>{{ card.by ? t('common.call.groupInvite', { name: card.by }) : t('common.call.invite') }}</span></span>
        <button type="button" class="round" data-act="decline" :aria-label="t('common.call.decline')" @click="card.decline()"><Icon name="call-end" :size="23" /></button>
        <button type="button" class="round" data-act="accept" :aria-label="t('common.call.accept')" @click="accept"><Icon name="call" :size="21" /></button>
      </section>
    </Transition>
    <RouterLink v-if="card && !card.ringing && away" class="pill" data-part="call-pill" :to="card.to" :aria-label="t('common.call.back', { name: card.name })">
      <Icon name="call" :size="15" /><span>{{ card.since ? clockOf(seconds) : t('common.call.waiting') }}</span>
    </RouterLink>
  </div>
</template>

<style scoped>
@layer components {
  .host { position: fixed; z-index: 85; inset: calc(10px + var(--safe-top)) 0 auto; display: flex; justify-content: center; pointer-events: none; }
  .host > * { pointer-events: auto; }
  .card {
    width: min(100% - 20px, 420px); padding: 14px; display: flex; align-items: center; gap: 12px; color: var(--text);
    border: 1px solid var(--glass-border); border-radius: 28px; background: var(--glass-solid); box-shadow: 0 16px 36px -12px rgb(var(--shadow-rgb) / 0.5);
  }
  .face { position: relative; flex: none; display: grid; }
  .face > * { grid-area: 1 / 1; }
  .face :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .face i { border-radius: 50%; border: 1.5px solid var(--call-take); animation: ripple 1.8s ease-out infinite; }
  .face i + i { animation-delay: 0.9s; }
  .words { flex: 1; min-width: 0; display: grid; gap: 1px; }
  .words b { font-size: 16px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .words span { font-size: 13px; color: var(--text-soft); }
  .round { flex: none; width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; color: var(--call-ink); transition: transform 0.15s; }
  .round:active { transform: scale(0.92); }
  [data-act='decline'] { background: var(--call-end); }
  [data-act='accept'] { background: var(--call-take); animation: nudge 1.8s ease-in-out infinite; }
  .pill {
    position: absolute; right: 10px; top: 44px; min-height: 36px; padding: 0 13px; display: flex; align-items: center; gap: 6px; border-radius: 18px; text-decoration: none;
    background: var(--call-take); color: var(--call-ink); font-size: 13px; font-variant-numeric: tabular-nums; box-shadow: 0 8px 20px -8px rgb(var(--shadow-rgb) / 0.5);
  }
  .pill::after { content: ''; position: absolute; inset: -4px; }
  .drop-enter-active, .drop-leave-active { transition: transform 0.34s cubic-bezier(.2, .9, .3, 1.1), opacity 0.2s; }
  .drop-enter-from, .drop-leave-to { transform: translateY(-120%); opacity: 0; }
  @keyframes ripple { from { transform: scale(1); opacity: 0.8; } to { transform: scale(1.5); opacity: 0; } }
  @keyframes nudge { 0%, 60%, 100% { rotate: 0deg; } 68% { rotate: -12deg; } 76% { rotate: 10deg; } 84% { rotate: -6deg; } }
  @media (prefers-reduced-motion: reduce) { .face i, [data-act='accept'] { animation: none; } }
}
</style>
