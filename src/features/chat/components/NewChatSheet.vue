<script setup lang="ts">
// 開新對話：選一張角色卡；有好幾句開場白時再選一句。
import { computed, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { featureRoute, isUsable, loadRepo } from '@/core/feature'
import { listCharacters, type CharacterSummary } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, BottomSheet, EmptyState, GlassButton, showToast } from '@/ui'
import type { ChatRepo } from '../data/repo'
import { greetingsOf } from '../logic/cards'

const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const router = useRouter()
const cards = shallowRef<CharacterSummary[]>([])
const card = shallowRef<CharacterSummary>()
const greetings = ref<string[]>([])
const busy = ref(false)
const title = computed(() => (card.value ? t('chat.pickGreeting') : t('chat.pickCard')))
watch(open, async (on) => {
  if (!on) return
  card.value = undefined
  cards.value = await listCharacters().catch(() => [])
})

async function start(characterId: string, greeting = ''): Promise<void> {
  if (busy.value) return
  busy.value = true
  try {
    const id = await (await loadRepo<ChatRepo>('chat')).create({ characterId, greeting })
    open.value = false
    await router.push(featureRoute('chat', 'room', { id }))
  } catch { showToast(t('common.error'), 'error') } finally { busy.value = false }
}
async function choose(c: CharacterSummary): Promise<void> {
  greetings.value = await greetingsOf(c.id).catch(() => [])
  if (greetings.value.length < 2) return start(c.id, greetings.value[0])
  card.value = c
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <div v-if="card" class="greets">
      <button v-for="(g, i) in greetings" :key="i" type="button" class="greet" :disabled="busy" @click="start(card.id, g)">{{ g }}</button>
      <GlassButton variant="ghost" :disabled="busy" @click="start(card.id)">{{ t('chat.noGreeting') }}</GlassButton>
    </div>
    <EmptyState v-else-if="!cards.length" :text="t('chat.noCards')">
      <RouterLink v-if="isUsable('character')" :to="featureRoute('character', 'edit')">{{ t('chat.writeCard') }}</RouterLink>
    </EmptyState>
    <div v-else class="grid">
      <button v-for="c in cards" :key="c.id" type="button" class="who" :disabled="busy" :data-character="c.id" @click="choose(c)">
        <AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="58" shape="round" /><span>{{ c.name }}</span>
      </button>
    </div>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 16px 8px; padding: 6px 0 14px; }
  .who { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 13.5px; }
  .who span:last-child { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .greets { display: flex; flex-direction: column; gap: 10px; padding-bottom: 12px; }
  .greet { padding: 12px 14px; text-align: start; font-size: 14px; line-height: 1.7; white-space: pre-wrap; border: 1px solid var(--ghost-border); border-radius: 16px; background: var(--ghost-bg); display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
  .greet:hover { border-color: currentColor; }
}
</style>
