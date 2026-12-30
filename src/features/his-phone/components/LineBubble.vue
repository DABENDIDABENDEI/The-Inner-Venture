<script setup lang="ts">
// 他手機裡的一則訊息，右邊是他。群聊裡別人說的話前面有頭像和名字；語音、照片、通話、分享照聊天裡真的那則顯示。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, Icon, type IconName } from '@/ui'
import type { ChatLine } from '../types'
import ShotPic from './ShotPic.vue'

/** first：和上一句不是同一個人說的，要寫名字。 */
const props = defineProps<{ line: ChatLine; first?: boolean }>()
const { t } = useI18n()
const ICONS: Partial<Record<NonNullable<ChatLine['kind']>, IconName>> = { voice: 'mic', call: 'call', card: 'share' }
const icon = computed(() => (props.line.icon as IconName | undefined) ?? (props.line.kind && ICONS[props.line.kind]))
const words = computed(() => (props.line.kind === 'call' ? t('his-phone.chats.called') : props.line.text))
const tail = computed(() => (props.line.gone ? 'recalled' : props.line.you ? 'byYou' : ''))
</script>

<template>
  <div class="line" :data-from="line.from" :data-gone="line.gone || undefined" :data-you="line.you || undefined" :data-group="line.by ? (first ? 'first' : 'more') : undefined">
    <AvatarBlob v-if="line.by && first" class="face" :seed="line.by.seed" :asset-id="line.by.avatarId" :size="30" shape="round" />
    <b v-if="line.by && first" class="by">{{ line.by.name }}</b>
    <span v-if="line.kind === 'photo'" class="photo"><ShotPic :shot="{ id: '', what: '', at: 0, assetId: line.assetId }" /></span>
    <span v-if="words" class="bubble"><Icon v-if="icon" :name="icon" :size="16" />{{ words }}</span>
    <small v-if="tail">{{ t(`his-phone.chats.${tail}`) }}</small>
  </div>
</template>

<style scoped>
@layer features {
  .line { position: relative; max-width: 78%; align-self: flex-start; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
  .line[data-from='him'] { align-self: flex-end; align-items: flex-end; }
  .line[data-group] { padding-inline-start: 38px; }
  .line[data-group='first'] { margin-top: 6px; }
  .face { position: absolute; top: 2px; left: 0; }
  .line :deep([data-part='avatar']) { border: 0; box-shadow: none; }
  .by { padding-inline: 4px; font-size: 12px; font-weight: 500; color: rgb(var(--his-text-rgb) / 0.58); }
  .bubble { padding: 9px 14px; font-size: 16px; line-height: 1.45; border-radius: 19px 19px 19px 6px; background: var(--his-bubble); box-shadow: 0 1px 2px rgb(var(--his-shade-rgb) / 0.08); overflow-wrap: anywhere; white-space: pre-wrap; }
  .bubble svg { display: inline-block; margin-inline-end: 6px; vertical-align: -2.5px; }
  .line[data-from='him'] .bubble { color: rgb(var(--his-ink-rgb)); background: var(--his-accent); border-radius: 19px 19px 6px 19px; }
  .line[data-gone] .bubble { background: none; color: rgb(var(--his-text-rgb) / 0.75); box-shadow: inset 0 0 0 1.3px color-mix(in srgb, var(--his-accent) 55%, transparent); animation: reveal 0.5s ease-out; }
  .photo { width: 168px; aspect-ratio: 4 / 5; overflow: hidden; border-radius: 19px; }
  small { padding-inline: 6px; font-size: 11.5px; color: rgb(var(--his-text-rgb) / 0.5); }
  @keyframes reveal { from { opacity: 0; filter: blur(7px); } }
}
</style>
