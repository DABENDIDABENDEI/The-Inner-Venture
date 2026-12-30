<script setup lang="ts">
// 輸入列下面的表情。小表情點了放進正在寫的那句話，表情包點了直接傳。
import { computed, onMounted, ref } from 'vue'
import { featureRoute } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { readSetting, writeSetting } from '@/core/storage'
import { Icon } from '@/ui'
import { loadPacks, packName, packs, recentStickers, type Sticker } from '../data/stickers'
import StickerImage from './StickerImage.vue'

const emit = defineEmits<{ pick: [emoji: string]; send: [sticker: Sticker] }>()
const { t } = useI18n()
const EMOJI = '😀 😂 🥹 😊 😍 🥰 😘 😋 😜 🤭 🫣 🤔 😏 🙄 😮‍💨 😴 😳 🥺 😢 😭 😤 😡 🤯 😱 🫠 🤡 👻 🐶 🐱 🐰 🐻 🐧 👍 👎 👌 🙏 👏 💪 🫶 🤝 ❤️ 💔 💤 ✨ 🎉 🌙 ☀️ 🌧️ 🌸 🍚 🍜 🍟 🍕 🍰 🧋 ☕'.split(' ')
const [TAB, FACES, RECENT] = ['chat.stickers.tab', 'emoji', 'recent']
/** 記住上次停在哪一頁。 */
const tab = ref(readSetting(TAB, FACES))
const shown = computed(() => packs.value.filter((p) => !p.hidden))
const pack = computed(() => shown.value.find((p) => p.id === tab.value))
/** 剛傳出去的不馬上換到第一個，免得連續點的時候點錯。 */
const recent = ref<Sticker[]>([])
const list = computed(() => (tab.value === RECENT ? recent.value : pack.value?.items))
const manage = (id?: string) => featureRoute('chat', 'stickers', id ? { pack: id } : {})
function open(id: string): void {
  tab.value = id
  recent.value = recentStickers()
  writeSetting(TAB, id)
}
onMounted(async () => {
  await loadPacks().catch(() => {})
  open(tab.value !== RECENT && !pack.value ? FACES : tab.value)
})
</script>

<template>
  <div class="panel">
    <div v-if="tab === FACES" class="grid emoji" role="group" :aria-label="t('chat.sticker.emoji')">
      <button v-for="e in EMOJI" :key="e" type="button" @click="emit('pick', e)">{{ e }}</button>
    </div>
    <div v-else :key="tab" class="grid stickers" role="group" :aria-label="pack ? packName(pack) : t('chat.sticker.recent')">
      <button v-for="x in list" :key="x.id" type="button" :data-sticker="x.id" :aria-label="t('chat.sticker.send', { name: x.name || t('chat.sticker.untitled') })" @click="emit('send', x)">
        <StickerImage :sticker="x" quiet class="face" /><small v-if="x.name">{{ x.name }}</small>
      </button>
      <p v-if="!list?.length" class="none">{{ t(tab === RECENT ? 'chat.sticker.noRecent' : 'chat.sticker.empty') }}<RouterLink v-if="tab !== RECENT" :to="manage(tab)">{{ t('chat.sticker.add') }}</RouterLink></p>
    </div>
    <div class="tabs">
      <div class="kinds" role="tablist" :aria-label="t('chat.emoji')">
        <button type="button" role="tab" :aria-selected="tab === FACES" :data-tab="FACES" :aria-label="t('chat.sticker.emoji')" @click="open(FACES)"><Icon name="smile" :size="22" /></button>
        <button type="button" role="tab" :aria-selected="tab === RECENT" :data-tab="RECENT" :aria-label="t('chat.sticker.recent')" @click="open(RECENT)"><Icon name="clock" :size="22" /></button>
        <button v-for="p in shown" :key="p.id" type="button" role="tab" :aria-selected="tab === p.id" :data-tab="p.id" :aria-label="packName(p)" @click="open(p.id)">
          <StickerImage v-if="p.items[0]" :sticker="p.items[0]" quiet class="cover" /><Icon v-else name="heart" :size="22" />
        </button>
      </div>
      <RouterLink :to="manage(pack?.id)" class="manage" :aria-label="t('chat.sticker.manage')"><Icon name="gear" :size="22" /></RouterLink>
    </div>
  </div>
</template>

<style scoped>
@layer features {
  .panel { height: 100%; display: flex; flex-direction: column; }
  .grid { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; display: grid; align-content: start; padding-top: 6px; }
  .grid::-webkit-scrollbar, .kinds::-webkit-scrollbar { display: none; }
  .emoji { grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); }
  .emoji button { height: 44px; font-size: 25px; line-height: 1; border-radius: 12px; }
  .stickers { grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 4px 6px; padding-bottom: 6px; }
  .stickers button { min-width: 0; display: flex; flex-direction: column; align-items: center; padding: 4px 2px; border-radius: 14px; }
  .stickers button:active { transform: scale(0.94); }
  .face { width: 66px; height: 66px; }
  .stickers small { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; line-height: 1.5; color: var(--text-soft); }
  .grid button:hover { background: var(--hairline); }
  .none { grid-column: 1 / -1; min-height: 120px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 14px; color: var(--text-soft); }
  .none a { min-height: 44px; display: grid; place-items: center; padding: 0 16px; color: var(--accent); }
  .tabs { flex: none; display: flex; align-items: center; border-top: 1px solid var(--hairline); }
  .kinds { flex: 1; min-width: 0; display: flex; gap: 2px; overflow-x: auto; scrollbar-width: none; }
  .kinds button, .manage { flex: none; width: 46px; height: 44px; display: grid; place-items: center; border-radius: 12px; color: var(--text-soft); }
  .kinds [aria-selected='true'] { color: var(--accent); background: var(--accent-soft); }
  .cover { width: 30px; height: 30px; }
}
</style>
