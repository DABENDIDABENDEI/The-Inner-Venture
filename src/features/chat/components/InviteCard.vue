<script setup lang="ts">
// 邀請卡，做成一張票：上面是誰邀你、做什麼、他說的一句話，撕線下面是接受或拒絕。回應過就蓋上印章，還能再打開。
import { computed } from 'vue'
import { isUsable, type ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon, type IconName } from '@/ui'
import type { Face } from './ChatFace.vue'

const props = defineProps<{ card: ShareCard; mine: boolean; face?: Face; name?: string }>()
const emit = defineEmits<{ answer: [yes: boolean] }>()
const { t } = useI18n()
const state = computed(() => props.card.invite?.state)
/** 接受以後有沒有地方可以去。 */
const goes = computed(() => !!props.card.link && isUsable(props.card.link.feature))
</script>

<template>
  <div class="wrap" data-part="invite" :data-state="state ?? 'open'">
    <div class="ticket">
      <div class="top">
        <span class="pic"><AvatarBlob :seed="face?.seed" :asset-id="face?.avatarId" :size="46" shape="round" /><i class="badge"><Icon :name="(card.icon ?? 'sparkle') as IconName" :size="14" /></i></span>
        <span class="txt"><small>{{ mine ? t('chat.invite.mine') : t('chat.invite.his', { name: name ?? '' }) }}</small><b>{{ card.title }}</b></span>
        <span v-if="state && !mine" class="stamp">{{ t(`chat.invite.stamp.${state}`) }}</span>
      </div>
      <p v-if="card.note" class="note">{{ card.note }}</p>
      <div class="acts">
        <template v-if="!mine && !state">
          <button type="button" data-act="decline" @click.stop="emit('answer', false)">{{ t('chat.invite.no') }}</button>
          <button type="button" class="yes" data-act="accept" @click.stop="emit('answer', true)">{{ t('chat.invite.yes') }}</button>
        </template>
        <button v-else-if="goes && state !== 'no'" type="button" class="yes" data-act="open" @click.stop="emit('answer', true)">{{ t(state ? 'chat.share.open' : 'chat.invite.start') }}</button>
        <button v-else-if="state === 'no'" type="button" data-act="accept" @click.stop="emit('answer', true)">{{ t('chat.invite.again') }}</button>
        <span v-else class="done">{{ t('chat.invite.done') }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  /* 票的兩邊各有一個半圓缺口，位置就在撕線上。 */
  .wrap { width: 248px; max-width: 100%; --cut: 45px; filter: drop-shadow(0 6px 14px rgb(var(--shadow-rgb) / 0.16)); }
  .ticket {
    border-radius: 18px; background: linear-gradient(165deg, var(--accent-soft), transparent 62%), linear-gradient(var(--face, transparent), var(--face, transparent)), var(--read-bg); color: var(--text); text-shadow: none; overflow: hidden;
    mask: radial-gradient(circle 7px at 0 calc(100% - var(--cut)), transparent 96%, black), radial-gradient(circle 7px at 100% calc(100% - var(--cut)), transparent 96%, black); mask-composite: intersect;
  }
  /* 深色時聊天背景和底色一樣黑，墊一層面板色才看得出邊。 */
  [data-theme='dark'] .ticket { --face: var(--panel-bg); }
  .top { position: relative; display: flex; align-items: center; gap: 12px; padding: 16px 16px 12px; }
  .pic { position: relative; flex: none; }
  .badge { position: absolute; inset: auto -5px -3px auto; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; border: 2px solid var(--read-bg); background: var(--pill-bg); color: var(--pill-text); }
  .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  small { font-size: 11.5px; color: var(--text-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  b { font-size: 17px; font-weight: var(--weight-medium); letter-spacing: 0.5px; line-height: 1.35; overflow-wrap: anywhere; }
  .note { padding: 0 16px 14px; font-size: 13px; line-height: 1.6; overflow-wrap: anywhere; }
  .acts { height: var(--cut); display: flex; margin-inline: 14px; border-top: 1.5px dashed var(--ghost-border); }
  .acts > * { flex: 1; display: grid; place-items: center; font-size: 13.5px; color: var(--text-soft); }
  .acts .yes { color: var(--text); font-weight: var(--weight-medium); }
  .acts button + button { border-inline-start: 1px solid var(--row-border); }
  .acts button:active { opacity: 0.6; }
  .stamp { position: absolute; inset: 12px 12px auto auto; padding: 2px 8px; border: 1.5px solid currentColor; border-radius: 6px; font-size: 11px; letter-spacing: 1px; rotate: 10deg; color: var(--accent); opacity: 0.9; }
  [data-state='no'] .stamp { color: var(--text-soft); }
  @media (prefers-reduced-motion: no-preference) {
    .stamp { animation: press 320ms cubic-bezier(0.2, 1.4, 0.4, 1) backwards; }
    @keyframes press { from { scale: 1.9; opacity: 0; } }
  }
}
</style>
