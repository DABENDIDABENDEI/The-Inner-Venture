<script setup lang="ts">
// 鎖屏上的通知：誰找你、說了什麼。點一則，解鎖後直接打開那裡。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon, type IconName } from '@/ui'
import { unread, type Unread } from '../../composables/useInbox'
import { lockOptions } from '../../composables/useLock'
import { useRelativeTime } from '../../composables/useRelativeTime'

defineEmits<{ open: [item: Unread] }>()
const { t } = useI18n()
const relative = useRelativeTime()
/** 畫面越高放越多則。 */
const most = innerHeight < 620 ? 2 : innerHeight < 740 ? 3 : 4
const list = computed(() => (lockOptions.value.show === 'none' ? [] : unread.value))
const shown = computed(() => list.value.slice(0, most))
const more = computed(() => list.value.length - shown.value.length)
const textOf = (x: Unread): string => (lockOptions.value.show === 'all' ? x.text : t('shell.lock.newMessage'))
</script>

<template>
  <div class="notices" data-part="lock-notices">
    <TransitionGroup name="in">
      <button v-for="x in shown" :key="x.key" type="button" class="notice" data-part="lock-notice" :data-key="x.key" @click="$emit('open', x)">
        <span v-if="x.seed === undefined" class="app"><Icon :name="x.icon as IconName" :size="20" /></span>
        <span v-else class="face"><AvatarBlob :seed="x.seed" :asset-id="x.avatarId" :size="40" shape="round" /><span class="from"><Icon :name="x.icon as IconName" :size="11" /></span></span>
        <span class="words">
          <span class="head"><b>{{ x.name }}</b><time>{{ relative(x.at) }}</time></span>
          <span class="text">{{ textOf(x) }}</span>
        </span>
        <span v-if="(x.count ?? 1) > 1" class="n">{{ x.count }}</span>
      </button>
    </TransitionGroup>
    <p v-if="more" class="more">{{ t('shell.lock.more', { n: more }) }}</p>
  </div>
</template>

<style scoped>
@layer components {
  .notices { width: min(100% + 32px, 432px); min-height: 0; display: flex; flex-direction: column; gap: 9px; overflow-y: auto; scrollbar-width: none; padding: 4px 16px 18px; }
  .notices::-webkit-scrollbar { display: none; }
  .notice {
    flex: none; width: 100%; padding: 11px 14px; display: flex; align-items: center; gap: 12px; text-align: start; color: var(--text); text-shadow: none;
    border: 1px solid var(--glass-border); border-radius: 22px; background: var(--glass-solid); box-shadow: 0 6px 20px -8px rgb(var(--shadow-rgb) / 0.3);
  }
  .notice:active { opacity: 0.75; }
  .app { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 12px; background: var(--accent-soft); color: var(--accent); }
  .face { position: relative; flex: none; display: grid; }
  .face :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .from { position: absolute; right: -4px; bottom: -3px; width: 20px; height: 20px; display: grid; place-items: center; border-radius: 50%; background: var(--pill-bg); color: var(--pill-text); }
  .words { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .head { display: flex; align-items: baseline; gap: 8px; }
  b { min-width: 0; font-size: 14px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  time { flex: none; margin-inline-start: auto; font-size: 11.5px; color: var(--text-soft); }
  .text { font-size: 13.5px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
  .n { flex: none; min-width: 20px; height: 20px; padding: 0 6px; display: grid; place-items: center; border-radius: 10px; font-size: 11px; font-weight: 600; background: var(--badge-bg); color: var(--badge-text); }
  .more { margin: 2px 0 0; font-size: 12.5px; text-align: center; }
  .in-enter-active { transition: opacity 240ms, transform 320ms cubic-bezier(.2, .9, .3, 1.1); }
  .in-enter-from { opacity: 0; transform: translateY(14px) scale(0.97); }
  @media (prefers-reduced-motion: reduce) { .in-enter-active { transition: none; } }
}
</style>
