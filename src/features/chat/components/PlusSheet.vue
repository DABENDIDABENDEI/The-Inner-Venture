<script setup lang="ts">
// 「＋」：從其他 App 挑一樣東西分享給他，或換聊天裝扮。
import { ref, shallowRef, watch } from 'vue'
import { featureRoute, type ChatLinkContext, type ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { shareSources } from '@/core/links'
import { AsyncBlock, BottomSheet, GlassButton, Icon, type IconName } from '@/ui'
import ShareCardView from './ShareCardView.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ context: ChatLinkContext }>()
const emit = defineEmits<{ share: [card: ShareCard] }>()
const { t } = useI18n()
const sources = shareSources()
const picked = ref('')
const cards = shallowRef<ShareCard[]>([])
const loading = ref(false)
const failed = ref(false)
watch(open, () => { picked.value = '' })

async function pick(key: string): Promise<void> {
  picked.value = key
  loading.value = true
  failed.value = false
  try {
    const found = await sources.find((s) => s.key === key)!.list(props.context)
    if (picked.value === key) cards.value = found
  } catch { failed.value = true } finally { loading.value = false }
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="picked ? sources.find((s) => s.key === picked)?.label : t('chat.plus')">
    <template v-if="picked">
      <GlassButton variant="ghost" size="sm" @click="picked = ''">{{ t('common.back') }}</GlassButton>
      <AsyncBlock :loading="loading" :error="failed || undefined" :empty="!cards.length" :empty-text="t('chat.share.empty')" @retry="pick(picked)">
        <div class="cards">
          <button v-for="(c, i) in cards" :key="i" type="button" class="pick" @click="emit('share', c)"><ShareCardView :card="{ ...c, link: undefined }" /></button>
        </div>
      </AsyncBlock>
    </template>
    <div v-else class="grid">
      <button v-for="s in sources" :key="s.key" type="button" class="tile" :data-source="s.key" @click="pick(s.key)"><span class="ic"><Icon :name="s.icon as IconName" /></span>{{ s.label }}</button>
      <RouterLink class="tile" data-go="look" :to="featureRoute('chat', 'look', { id: context.chatId })"><span class="ic"><Icon name="palette" /></span>{{ t('chat.look.title') }}</RouterLink>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 14px 8px; padding: 6px 0 14px; }
  .tile { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 12.5px; line-height: 1.4; color: inherit; text-decoration: none; }
  .ic { width: 52px; height: 52px; border-radius: 18px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .tile:hover .ic { border-color: currentColor; }
  .cards { display: flex; flex-direction: column; gap: 10px; padding: 12px 0; }
  .pick { padding: 10px 12px; text-align: start; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); }
  .pick:hover { border-color: currentColor; }
}
</style>
