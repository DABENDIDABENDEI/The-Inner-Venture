<script setup lang="ts">
// 他的鎖屏：大時鐘、一則你傳來的通知；點「解鎖」才出現密碼鍵盤；沒設密碼的直接打開。
import { ref } from 'vue'
import { formatMonthDayWeekday, formatTime, useI18n } from '@/core/i18n'
import { AvatarBlob } from '@/ui'
import PassPad from './PassPad.vue'
import type { LockInfo } from '../types'

const props = defineProps<{ info: LockInfo; code: string; wrong: boolean }>()
const emit = defineEmits<{ press: [key: string]; open: [] }>()
const { t } = useI18n()
const now = new Date()
const asking = ref(false)
function unlock(): void {
  if (props.info.locked) asking.value = true
  else emit('open')
}
</script>

<template>
  <div class="lock">
    <div class="clock">
      <span class="date">{{ formatMonthDayWeekday(now) }}</span>
      <span class="time">{{ formatTime(now) }}</span>
    </div>
    <template v-if="!asking">
      <div v-if="info.notice" class="notice" data-part="notice">
        <AvatarBlob :seed="info.notice.seed" :asset-id="info.notice.avatarId" :size="34" shape="soft" />
        <span class="n-body">
          <span class="n-head"><b>{{ info.notice.from }}</b><span>{{ info.notice.time }}</span></span>
          <span class="n-text">{{ info.notice.text }}</span>
        </span>
      </div>
      <button type="button" class="unlock" @click="unlock">{{ t('his-phone.unlock') }}</button>
    </template>
    <template v-else>
      <PassPad :code="code" :wrong="wrong" @press="emit('press', $event)" />
      <p class="hint">{{ info.hint }}</p>
    </template>
  </div>
</template>

<style scoped>
@layer features {
  .lock { height: 100%; display: flex; flex-direction: column; align-items: center; padding: 34px 18px 22px; gap: 18px; color: rgb(var(--his-ink-rgb)); }
  .clock { display: flex; flex-direction: column; align-items: center; text-shadow: 0 0 12px rgb(var(--his-ink-rgb) / 0.55); }
  .date { font-size: 13px; letter-spacing: 2px; opacity: 0.9; }
  .time { font-size: 72px; font-weight: var(--weight-thin); line-height: 1.05; letter-spacing: 2px; }
  @container phone (min-width: 700px) and (max-height: 700px) { .lock { padding: 18px 18px 14px; gap: 8px; } .time { font-size: 46px; } }
  .notice {
    width: 100%; display: flex; gap: 10px; padding: 12px; border-radius: 18px;
    background: rgb(var(--his-ink-rgb) / 0.16); border: 1px solid rgb(var(--his-ink-rgb) / 0.3); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  }
  .n-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .n-head { display: flex; justify-content: space-between; font-size: 11px; opacity: 0.85; }
  .n-head b { font-weight: var(--weight-regular); }
  .n-text { font-size: 13.5px; }
  .unlock {
    margin-top: auto; height: 40px; padding: 0 28px; border-radius: 20px; font-size: 13px; letter-spacing: 3px; color: inherit;
    background: rgb(var(--his-ink-rgb) / 0.18); border: 1px solid rgb(var(--his-ink-rgb) / 0.4);
  }
  .hint { font-size: 11px; opacity: 0.75; margin-top: auto; }
}
</style>
