<script setup lang="ts">
// 自訂外觀面板：預覽、樣式／圖示／CSS 三個分頁、跟隨全局、套用到全部。改了立刻生效。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, OverlayLayer, SegPick, useEscape, type IconName } from '@/ui'
import { PACKS, type PackId } from '../../packs/packs'
import { known, myPacks } from '../../packs/mine'
import { usePackName } from '../../packs/usePack'
import StyleFields from './StyleFields.vue'
import IconFields from './IconFields.vue'
import CssFields from './CssFields.vue'
import { customTab, type CustomTab } from '../../customize/editMode'
import { deskPack, applyToAll, kindOf, ownStyle, resetItem, setItemStyle } from '../../customize/store'
import { baseStyle, type ItemStyle } from '../../customize/styleModel'
import { inSide, surface } from '../../layout/layoutStore'
import { useItemLook } from '../../composables/useItemLook'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ itemKey: string; name: string; icon: string }>()
defineEmits<{ switchArea: [] }>()
const { t } = useI18n()
useEscape(open)
const kind = computed(() => kindOf(props.itemKey))
const kindName = computed(() => t(kind.value === 'widget' ? 'shell.edit.kindWidget' : 'shell.edit.kindApp'))
const value = computed<ItemStyle>(() => ({ ...baseStyle(), ...ownStyle(props.itemKey) }))
const look = useItemLook(() => props.itemKey)
const tabs = computed(() => (['style', 'icon', 'css'] as CustomTab[]).map((v) => ({ v, label: t(`shell.edit.tabs.${v}`) })))
const set = (patch: Partial<ItemStyle>): void => setItemStyle(props.itemKey, patch)
const packName = usePackName()
type PackChoice = PackId | 'auto'
const packs = computed(() => (['auto', ...PACKS, ...myPacks.value.map((p) => p.id)] as PackChoice[]).map((v) => ({ v, label: v === 'auto' ? t('shell.packs.auto') : packName(v, true) })))
const pack = computed<PackChoice>({ get: () => (value.value.pack ? known(value.value.pack) : 'auto'), set: (v) => set({ pack: v === 'auto' ? undefined : v }) })
const rename = (e: Event): void => set({ name: (e.target as HTMLInputElement).value })
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="scrim" :aria-label="t('shell.edit.closePanel')" @click="open = false" />
    <section class="sheet" role="dialog" aria-modal="true" :aria-label="t('shell.edit.title', { name })" data-part="customize-sheet">
      <div class="head" data-sheet-handle>
        <h2>{{ t('shell.edit.title', { name }) }}</h2>
        <button v-if="surface === 'wide'" type="button" class="area" data-part="switch-area" @click="$emit('switchArea')">{{ t(inSide(itemKey) ? 'shell.edit.toBoard' : 'shell.edit.toSide') }}</button>
        <button type="button" class="done" @click="open = false">{{ t('shell.edit.done') }}</button>
      </div>
      <SegPick v-model="customTab" :options="tabs" :label="t('shell.edit.tabsLabel')" block />
      <div class="pv">
        <span class="tile" :class="{ art: look.art && !look.custom }" :data-look="deskPack" v-bind="look.tile" :style="look.vars" aria-hidden="true">
          <img v-if="look.img" :src="look.img" alt="" :class="look.fit" :style="{ opacity: look.imgOp }">
          <img v-else-if="look.art" :src="look.art" :data-art-set="look.artSet" alt="" class="drawn">
          <Icon v-else :name="look.line || (icon as IconName)" :size="26" />
        </span>
        <label v-if="kind === 'app'" class="field"><span>{{ t('shell.edit.name') }}</span>
          <input type="text" maxlength="12" :value="value.name" :placeholder="t('shell.edit.nameHint')" @input="rename">
        </label>
        <div v-else class="field"><span>{{ t('shell.packs.widget') }}</span><SegPick v-model="pack" :options="packs" :label="t('shell.packs.widget')" /></div>
      </div>
      <div class="body">
        <StyleFields v-if="customTab === 'style'" :value="value" :widget="kind === 'widget'" @set="set" />
        <IconFields v-else-if="customTab === 'icon'" :value="value" :widget="kind === 'widget'" @set="set" />
        <CssFields v-else :css="value.css" :kind="kindName" @set="(css) => set({ css })" />
      </div>
      <div class="foot">
        <button type="button" class="ghost" @click="resetItem(itemKey)">{{ t('shell.edit.followGlobal') }}</button>
        <button type="button" class="pill" @click="applyToAll(itemKey)">{{ t('shell.edit.applyAll') }}</button>
      </div>
    </section>
  </OverlayLayer>
</template>

<style scoped>
@layer components {
  .scrim { position: fixed; inset: 0; z-index: 50; background: var(--scrim); }
  .sheet {
    position: fixed; z-index: 51; left: 8px; right: 8px; bottom: calc(8px + var(--safe-bottom)); height: min(560px, 86%, calc(100% - var(--safe-top) - var(--safe-bottom) - 8px));
    padding: 16px 20px 18px; border-radius: 34px; border: 1px solid var(--glass-border); background: var(--glass-solid); box-shadow: var(--glass-shadow);
    backdrop-filter: blur(28px) saturate(150%); -webkit-backdrop-filter: blur(28px) saturate(150%);
    display: flex; flex-direction: column; gap: 12px; text-shadow: none;
  }
  .head { flex: none; height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  h2 { flex: 1; min-width: 0; font-size: 16px; font-weight: var(--weight-light); letter-spacing: 2px; }
  .done { flex: none; height: 44px; padding: 0 18px; border-radius: 18px; background: var(--pill-bg); color: var(--pill-text); font-size: 13px; font-weight: var(--weight-regular); }
  .area { flex: none; height: 44px; padding: 0 16px; border: 1px solid var(--ghost-border); border-radius: 18px; background: var(--ghost-bg); color: inherit; font-size: 13px; }
  .pv { display: flex; align-items: center; gap: 16px; }
  .field { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 5px; font-size: 12px; }
  .field input { width: 100%; height: 40px; padding: 0 14px; border: 1px solid var(--ghost-border); border-radius: 14px; background: var(--ghost-bg); color: inherit; font-size: 16px; }
  /* 自製的美化包可能很多：換行，再多就在裡面捲。 */
  .field :deep([data-part='segment']) { max-width: 100%; max-height: 98px; flex-wrap: wrap; overflow-y: auto; scrollbar-width: none; }
  .field :deep([data-part='segment'] button) { white-space: nowrap; }
  .tile.art { border-color: transparent; background: var(--art-plate, none); box-shadow: none; }
  .tile .drawn { width: 92%; height: 92%; }
  .tile {
    position: relative; width: 64px; height: 64px; flex: none; display: flex; align-items: center; justify-content: center; overflow: hidden;
    border: var(--it-bw, 1px) solid var(--it-bc, var(--glass-border)); border-radius: var(--it-radius, var(--radius-icon));
    background: var(--it-bg, var(--icon-bg)); box-shadow: var(--it-shadow, var(--icon-shadow)); color: var(--it-color, var(--text));
  }
  .tile .cover { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .tile .center { width: 60%; height: 60%; object-fit: contain; }
  .body { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; gap: 12px; }
  .body > :deep(*) { flex-shrink: 0; }
  /* 電腦：靠右一條，左邊還看得到正在改的東西。 */
  @container phone (min-width: 1000px) {
    .scrim { background: none; }
    .sheet { left: auto; top: 0; width: 416px; height: auto; border-radius: 28px 0 0 28px; }
  }
  @container phone (max-height: 460px) { .pv { display: none; } .sheet { gap: 6px; padding: 6px 12px; } }
  .foot { flex: none; display: flex; gap: 10px; }
  .ghost, .pill { flex: 1; height: 44px; border-radius: 22px; font-size: 13px; font-weight: var(--weight-regular); }
  .ghost { border: 1px solid var(--glass-border); background: var(--ghost-bg); color: inherit; }
  .pill { background: var(--pill-bg); color: var(--pill-text); box-shadow: var(--pill-glow); }
}
</style>
