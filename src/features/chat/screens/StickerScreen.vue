<script setup lang="ts">
// 管理表情包：上面選分組，下面是這一組的每一張。可以一次上傳很多張、貼上連結清單、請 AI 看圖取名。
import { ref, shallowRef } from 'vue'
import { aiReady } from '@/core/ai'
import { useI18n } from '@/core/i18n'
import { AppScreen, AsyncBlock, GlassButton, Icon, ModalDialog, ToggleSwitch } from '@/ui'
import StickerEdit from '../components/StickerEdit.vue'
import StickerForm, { type StickerFormKind } from '../components/StickerForm.vue'
import StickerImage from '../components/StickerImage.vue'
import { useStickerBox } from '../composables/useStickerBox'
import { BUILT_IN, FIXED, packName, type Sticker } from '../data/stickers'

const { t } = useI18n()
const { packs, pack, picked, loading, error, busy, unnamed, load, change, upload, importList, autoName, create, drop, save, remove } = useStickerBox()
const input = ref<HTMLInputElement>()
const form = ref<StickerFormKind | ''>('')
const asking = ref(false)
const editing = ref(false)
const current = shallowRef<Sticker>()

function onFiles(): void {
  const files = [...input.value?.files ?? []]
  input.value!.value = ''
  if (files.length) void upload(files)
}
function edit(x: Sticker): void {
  current.value = x
  editing.value = true
}
function onForm(kind: StickerFormKind, text: string): void {
  if (kind === 'import') void importList(text)
  else if (kind === 'newPack') void create(text)
  else void change((p) => { p.name = text })
}
</script>

<template>
  <AppScreen screen="chat-stickers" feature="chat" :title="t('chat.sticker.title')" help="" back-to="/app/chat/home">
    <AsyncBlock :loading="loading" :error="error" @retry="load">
      <div v-if="pack" class="page">
        <div class="packs" role="tablist" :aria-label="t('chat.sticker.move')">
          <button v-for="p in packs" :key="p.id" type="button" role="tab" class="pack" :data-pack="p.id" :aria-selected="p.id === pack.id" @click="picked = p.id">
            <span class="cover"><StickerImage v-if="p.items[0]" :sticker="p.items[0]" quiet class="face" /><Icon v-else name="heart" :size="22" /></span><span class="name">{{ packName(p) }}</span>
          </button>
          <button type="button" class="pack" data-act="pack-new" @click="form = 'newPack'"><span class="cover"><Icon name="plus" :size="22" /></span><span class="name">{{ t('chat.sticker.newPack') }}</span></button>
        </div>
        <section class="card">
          <label class="use"><span>{{ t('chat.sticker.aiUse') }}<small>{{ t('chat.sticker.aiHint') }}</small></span><ToggleSwitch :model-value="pack.ai" :label="t('chat.sticker.aiUse')" @update:model-value="change((p) => { p.ai = $event })" /></label>
          <label v-if="pack.id === BUILT_IN" class="use"><span>{{ t('chat.sticker.show') }}</span><ToggleSwitch :model-value="!pack.hidden" :label="t('chat.sticker.show')" @update:model-value="change((p) => { p.hidden = !$event })" /></label>
        </section>
        <template v-if="pack.id !== BUILT_IN">
          <div class="adds">
            <GlassButton :disabled="!!busy" data-act="sticker-upload" @click="input?.click()"><Icon name="upload" :size="18" />{{ t('chat.sticker.upload') }}</GlassButton>
            <GlassButton variant="ghost" :disabled="!!busy" data-act="sticker-import" @click="form = 'import'"><Icon name="link" :size="18" />{{ t('chat.sticker.import') }}</GlassButton>
          </div>
          <input ref="input" hidden multiple type="file" accept="image/png,image/jpeg,image/webp,image/gif" :aria-label="t('chat.sticker.upload')" @change="onFiles">
          <p class="soft" role="status">{{ busy || t('chat.sticker.uploadHint') }}</p>
          <div v-if="unnamed.length && !busy" class="card notice">
            <span>{{ t('chat.sticker.unnamed', { n: unnamed.length }) }}</span>
            <GlassButton v-if="aiReady" size="sm" variant="ghost" data-act="sticker-name" @click="autoName">{{ t('chat.sticker.autoName') }}</GlassButton>
          </div>
        </template>
        <div class="grid">
          <component :is="pack.id === BUILT_IN ? 'div' : 'button'" v-for="x in pack.items" :key="x.id" :type="pack.id === BUILT_IN ? undefined : 'button'" class="cell" :data-sticker="x.id" @click="pack.id !== BUILT_IN && edit(x)">
            <StickerImage :sticker="x" quiet class="face" /><span class="name" :data-none="!x.name || undefined">{{ x.name || t('chat.sticker.untitled') }}</span>
          </component>
        </div>
        <div v-if="!FIXED.includes(pack.id)" class="ends">
          <button type="button" data-act="pack-rename" @click="form = 'renamePack'">{{ t('chat.sticker.renamePack') }}</button>
          <button type="button" data-act="pack-remove" @click="asking = true">{{ t('chat.sticker.removePack') }}</button>
        </div>
      </div>
    </AsyncBlock>
    <StickerForm v-model="form" :name="pack?.name ?? ''" @done="onForm" />
    <StickerEdit v-model:open="editing" :sticker="current" :pack="pack?.id ?? ''" :packs="packs" @save="(name, to) => save(current!, name, to)" @remove="remove(current!)" />
    <ModalDialog v-if="pack" v-model:open="asking" :title="t('chat.sticker.removeConfirm', { name: packName(pack) })" :message="t('chat.sticker.removeHint', { n: pack.items.length })" :confirm-text="t('chat.sticker.removePack')" danger @confirm="drop" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  .page { max-width: 620px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; padding-bottom: 24px; }
  .packs { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 0 -4px; }
  .packs::-webkit-scrollbar { display: none; }
  .pack { flex: none; width: 76px; padding: 4px; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 13px; }
  .cover { width: 60px; height: 60px; display: grid; place-items: center; border: 1px solid var(--row-border); border-radius: 20px; background: var(--row-bg); }
  .cover .face { width: 48px; height: 48px; }
  .pack[aria-selected='true'] { color: var(--accent); }
  .pack[aria-selected='true'] .cover { border-color: var(--accent); background: var(--accent-soft); }
  .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.5; }
  .card { display: grid; gap: 4px; padding: 10px 16px; border: 1px solid var(--row-border); border-radius: 20px; background: var(--row-bg); }
  .use { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 15.5px; }
  .use + .use { border-top: 1px solid var(--hairline); padding-top: 4px; }
  small { display: block; margin-top: 2px; font-size: 12.5px; line-height: 1.5; color: var(--text-soft); }
  .adds { display: flex; gap: 10px; }
  .adds > * { flex: 1; min-width: 0; }
  .soft { margin: -6px 0 0; font-size: 13px; line-height: 1.6; text-align: center; color: var(--text-soft); }
  .notice { display: flex; align-items: center; justify-content: space-between; font-size: 13.5px; line-height: 1.5; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 12px 8px; }
  .cell { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 2px; border-radius: 16px; font-size: 13px; }
  button.cell:hover { background: var(--hairline); }
  .cell .face { width: 76px; height: 76px; }
  .name[data-none] { color: var(--text-soft); }
  .ends { display: flex; justify-content: center; gap: 24px; }
  .ends button { min-height: 44px; font-size: 14px; color: var(--text-soft); }
  .ends button:last-child { color: var(--danger); }
}
</style>
