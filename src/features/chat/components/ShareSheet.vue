<script setup lang="ts">
// 從「＋」選了歌曲、隨筆這些之後：列出可以分享的東西，點一個就送出。邀請排成一格一格的。
import { computed, ref, shallowRef, watch } from 'vue'
import type { ChatLinkContext, ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { shareSources } from '@/core/links'
import { AsyncBlock, BottomSheet, CardCover } from '@/ui'
import ShareCardView from './ShareCardView.vue'

/** 正在挑哪一種；空的就是沒打開。 */
const source = defineModel<string>('source', { required: true })
const props = defineProps<{ context: ChatLinkContext }>()
const emit = defineEmits<{ share: [card: ShareCard] }>()
const { t } = useI18n()
const from = computed(() => shareSources().find((s) => s.key === source.value))
const open = computed({ get: () => !!from.value, set: (v) => { if (!v) source.value = '' } })
const cards = shallowRef<ShareCard[]>([])
const loading = ref(false)
const failed = ref(false)

async function load(): Promise<void> {
  const now = from.value
  if (!now) return
  loading.value = true
  failed.value = false
  try {
    const found = await now.list(props.context)
    if (source.value === now.key) cards.value = found
  } catch { failed.value = true } finally { loading.value = false }
}
watch(source, load)
</script>

<template>
  <BottomSheet v-model:open="open" :title="from?.label">
    <AsyncBlock :loading="loading" :error="failed || undefined" :empty="!cards.length" :empty-text="t('chat.share.empty')" @retry="load">
      <div v-if="cards[0]?.invite" class="tiles">
        <button v-for="c in cards" :key="c.invite!.key" type="button" class="tile" @click="emit('share', c)"><CardCover :icon="c.icon" :size="52" /><span>{{ c.title }}</span></button>
      </div>
      <div v-else class="cards">
        <button v-for="(c, i) in cards" :key="i" type="button" class="pick" @click="emit('share', c)"><ShareCardView :card="{ ...c, link: undefined }" /></button>
      </div>
    </AsyncBlock>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .cards { display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px; }
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 18px 6px; padding: 8px 0 20px; }
  .tile { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 12.5px; line-height: 1.4; }
  .tile:active { opacity: 0.7; }
  .pick { padding: 10px 12px; text-align: start; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); }
  .pick:hover { border-color: currentColor; }
}
</style>
