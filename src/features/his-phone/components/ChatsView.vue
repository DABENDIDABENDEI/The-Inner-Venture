<script setup lang="ts">
// 他和別人的聊天：列表點開看對話內容。
import { ref } from 'vue'
import { AvatarBlob, ChatBubble, GlassCard } from '@/ui'
import { useWhen } from '../composables/useWhen'
import type { ChatLog } from '../types'

defineProps<{ items: ChatLog[] }>()
const openId = ref<string>()
const when = useWhen()
</script>

<template>
  <div class="list">
    <GlassCard v-for="c in items" :key="c.id" radius="card" pad="0" class="chat">
      <button type="button" class="head" :aria-expanded="openId === c.id" @click="openId = openId === c.id ? undefined : c.id">
        <AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="42" />
        <span class="who"><span class="name">{{ c.name }}</span><span class="last">{{ c.lines[c.lines.length - 1].text }}</span></span>
        <span class="time">{{ when(c.at) }}</span>
      </button>
      <div v-if="openId === c.id" class="log">
        <ChatBubble v-for="(l, i) in c.lines" :key="i" :role="l.from === 'him' ? 'user' : 'char'">{{ l.text }}</ChatBubble>
      </div>
    </GlassCard>
  </div>
</template>

<style scoped>
@layer features {
  .list { display: flex; flex-direction: column; gap: 10px; }
  .chat { overflow: hidden; }
  .head { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 14px; text-align: left; color: inherit; }
  .who { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .name { font-size: 14.5px; letter-spacing: 1px; }
  .last { font-size: 12px; opacity: 0.75; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .time { font-size: 10.5px; opacity: 0.6; align-self: flex-start; }
  .log { display: flex; flex-direction: column; gap: 8px; padding: 4px 14px 16px; border-top: 1px solid var(--hairline); padding-top: 12px; }
}
</style>
