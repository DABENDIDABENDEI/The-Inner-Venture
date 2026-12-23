<script setup lang="ts">
// 「＋」：傳圖片、讓他先說，或從其他 App 挑一樣東西分享給他。
import { ref, shallowRef, watch } from 'vue'
import { prepareImage } from '@/core/assets'
import type { ChatLinkContext, ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { shareSources } from '@/core/links'
import { AsyncBlock, BottomSheet, GlassButton, Icon, showToast, type IconName } from '@/ui'
import ShareCardView from './ShareCardView.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ context: ChatLinkContext }>()
const emit = defineEmits<{ share: [card: ShareCard]; image: [picked: { id: string; release: () => void }]; speak: [] }>()
const { t } = useI18n()
const sources = shareSources()
const picked = ref('')
const cards = shallowRef<ShareCard[]>([])
const loading = ref(false)
const failed = ref(false)
const file = ref<HTMLInputElement>()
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
async function upload(): Promise<void> {
  const f = file.value?.files?.[0]
  if (!f) return
  file.value!.value = ''
  try { emit('image', await prepareImage(f)) } catch { showToast(t('common.badImage'), 'error') }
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
      <input ref="file" hidden type="file" accept="image/png,image/jpeg,image/webp" :aria-label="t('chat.sendImage')" @change="upload">
      <button type="button" class="tile" @click="file?.click()"><span class="ic"><Icon name="image" /></span>{{ t('chat.sendImage') }}</button>
      <button type="button" class="tile" @click="emit('speak')"><span class="ic"><Icon name="chat" /></span>{{ t('chat.letHim') }}</button>
      <button v-for="s in sources" :key="s.key" type="button" class="tile" :data-source="s.key" @click="pick(s.key)"><span class="ic"><Icon :name="s.icon as IconName" /></span>{{ s.label }}</button>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 14px 8px; padding: 6px 0 14px; }
  .tile { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 12.5px; line-height: 1.4; }
  .ic { width: 52px; height: 52px; border-radius: 18px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--ghost-border); background: var(--ghost-bg); }
  .tile:hover .ic { border-color: currentColor; }
  .cards { display: flex; flex-direction: column; gap: 10px; padding: 12px 0; }
  .pick { padding: 10px 12px; text-align: start; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); }
  .pick:hover { border-color: currentColor; }
}
</style>
