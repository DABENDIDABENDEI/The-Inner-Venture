<script setup lang="ts">
// 功能自己畫的卡片（紅包、禮物）。那個功能停用時，改用一般的分享卡。
import { computed, defineAsyncComponent } from 'vue'
import type { ChatLinkContext, ShareCard } from '@/core/feature'
import { cardOf } from '@/core/links'
import ShareCardView from './ShareCardView.vue'

const props = defineProps<{ card: ShareCard; mine: boolean; context?: ChatLinkContext }>()
// 只看 key：訊息重讀時卡片是新的物件，不能因此重建，打開到一半的畫面會不見。
const key = computed(() => props.card.view?.key)
const own = computed(() => { const def = cardOf(key.value); return def && defineAsyncComponent(async () => (await def.component()).default) })
</script>

<template>
  <component :is="own" v-if="own" :card="card" :mine="mine" :context="context" />
  <ShareCardView v-else :card="card" />
</template>
