<script setup lang="ts">
// 完成的計劃下面的留言：角色說的、你回的。點「回覆」指定回誰；沒有人來時可以請一位角色來。
import { computed, ref, watch } from 'vue'
import { formatTime, joined, useI18n } from '@/core/i18n'
import { AvatarBlob, BottomSheet, ChatComposer, CompanionSheet, GlassButton, Icon, TypingDots } from '@/ui'
import { useRemarks } from '../composables/useRemarks'
import type { Remark, Task } from '../types'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ task?: Task; date: string; talk: Remark[] }>()
const { t } = useI18n()
const { draft, target, writers, send, invite, remove, seen } = useRemarks(() => ({ id: props.task?.id ?? '', date: props.date }))
const inviting = ref(false)
const hint = computed(() => (target.value ? t('calendar.remark.replyTo', { name: target.value.name }) : t('calendar.remark.write')))
watch([open, () => props.talk.length], () => { if (open.value) void seen() })
watch(open, (on) => { if (on) target.value = undefined })
</script>

<template>
  <BottomSheet v-model:open="open" :title="task?.name ?? ''">
    <div class="list" role="log" :aria-label="t('calendar.remark.title')">
      <p v-if="!talk.length && !writers.length" class="none">{{ t('calendar.remark.none') }}</p>
      <article v-for="r in talk" :key="r.id" class="one" :data-from="r.from">
        <AvatarBlob :seed="r.seed" :asset-id="r.avatarId" :size="38" shape="round" />
        <div class="body">
          <p class="top"><b>{{ r.name }}</b><span>{{ formatTime(new Date(r.at)) }}</span></p>
          <p class="text"><span v-if="r.to" class="to">{{ t('calendar.remark.to', { name: r.to }) }}</span>{{ r.text }}</p>
          <p class="acts">
            <button v-if="r.from === 'him'" type="button" @click="target = target?.id === r.id ? undefined : r">{{ t('calendar.remark.reply') }}</button>
            <button type="button" @click="remove(r.id)">{{ t('common.delete') }}</button>
          </p>
        </div>
      </article>
      <p v-if="writers.length" class="writing"><TypingDots :label="t('calendar.remark.writing', { name: joined(writers) })" /><span aria-hidden="true">{{ t('calendar.remark.writing', { name: joined(writers) }) }}</span></p>
      <GlassButton variant="ghost" size="sm" class="ask" data-act="invite" @click="inviting = true"><Icon name="plus" :size="15" />{{ t('calendar.remark.invite') }}</GlassButton>
    </div>
    <template #actions>
      <button v-if="target" type="button" class="target" :aria-label="t('calendar.remark.stop')" @click="target = undefined"><span>{{ hint }}</span><Icon name="close" :size="14" /></button>
      <ChatComposer v-model="draft" :placeholder="hint" :send-label="t('calendar.remark.send')" @send="send" />
    </template>
  </BottomSheet>
  <CompanionSheet v-model:open="inviting" place="calendar-remark" :title="t('calendar.remark.invite')" @pick="invite" />
</template>

<style scoped>
@layer features {
  .list { min-height: 160px; display: flex; flex-direction: column; gap: 14px; padding: 4px 0 12px; }
  .none { margin: 24px 0 6px; text-align: center; font-size: 13.5px; color: var(--text-soft); }
  .one { display: flex; gap: 12px; }
  .body { flex: 1; min-width: 0; }
  .top { display: flex; align-items: baseline; gap: 8px; font-size: 13px; color: var(--text-soft); }
  .top b { min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .top span { flex: none; font-size: 12px; }
  .text { margin-top: 2px; font-size: 15px; line-height: 1.6; overflow-wrap: anywhere; white-space: pre-line; }
  .to { margin-inline-end: 6px; color: var(--accent); }
  .acts { display: flex; margin-inline-start: -8px; font-size: 12.5px; color: var(--text-soft); }
  .acts button { min-width: 44px; min-height: 34px; padding: 0 8px; }
  .writing { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--text-soft); }
  .ask { align-self: center; }
  .target { width: 100%; min-height: 36px; display: flex; align-items: center; justify-content: space-between; padding: 0 14px; font-size: 13px; color: var(--accent); }
}
</style>
