<script lang="ts">
import { reactive } from 'vue'

// 哪幾列是展開的。放在元件外面：點進世界書再回來，剛才展開的還在；重新整理後回到全部收合。
const opened = reactive(new Set<string>())
</script>

<script setup lang="ts">
// 聊天設定裡收成一列的區塊：不用展開就看得到開了幾個、開了哪些。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon } from '@/ui'

const props = defineProps<{ id: string; title: string; items: { label: string; on: boolean }[] }>()
const { t } = useI18n()
const on = computed(() => props.items.filter((i) => i.on))
const count = computed(() => (props.items.length ? t('chat.settings.fold.count', { n: on.value.length, all: props.items.length }) : t('chat.settings.fold.empty')))
const names = computed(() => on.value.map((i) => i.label).join('、'))
function remember(e: Event): void {
  if ((e.target as HTMLDetailsElement).open) opened.add(props.id)
  else opened.delete(props.id)
}
</script>

<template>
  <details class="fold" :data-fold="id" :open="opened.has(id)" @toggle="remember">
    <summary>
      <span class="main">
        <span class="title">{{ title }}</span>
        <span v-if="names" class="names">{{ names }}</span>
      </span>
      <span class="count" :class="{ off: !on.length }">{{ count }}</span>
      <Icon name="down" :size="16" class="chev" />
    </summary>
    <div class="inner"><slot /></div>
  </details>
</template>

<style scoped>
@layer features {
  .fold + .fold { border-top: 1px solid var(--hairline); }
  summary {
    min-height: 64px; padding: 10px 0; display: flex; align-items: center; gap: 10px; border-radius: 12px;
    cursor: pointer; list-style: none; -webkit-user-select: none; user-select: none;
  }
  summary::-webkit-details-marker { display: none; }
  summary:focus-visible { outline: 1.5px solid var(--accent); outline-offset: 2px; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .title { font-size: 14px; }
  .names { overflow: hidden; font-size: 12px; line-height: 1.5; color: var(--text-soft); text-overflow: ellipsis; white-space: nowrap; }
  /* 展開後下面就看得到每一項，不用再列一次名字。 */
  .fold[open] .names { display: none; }
  .count { flex: none; font-size: 12.5px; }
  .count.off { color: var(--text-soft); }
  .chev { flex: none; opacity: 0.7; }
  .fold[open] .chev { rotate: 180deg; }
  .inner { display: flex; flex-direction: column; gap: 14px; padding: 6px 0 16px; }
}
</style>
