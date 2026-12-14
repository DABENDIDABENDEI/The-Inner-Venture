<script setup lang="ts">
// 自訂外觀面板：預覽、樣式／圖示／CSS 三個分頁、跟隨全局、套用到全部。改了立刻生效。
import { computed } from 'vue'
import { useI18n } from '@/core/i18n'
import { Icon, OverlayLayer, useEscape, type IconName } from '@/ui'
import SegPick from './SegPick.vue'
import StyleFields from './StyleFields.vue'
import IconFields from './IconFields.vue'
import CssFields from './CssFields.vue'
import { customTab, type CustomTab } from '../../customize/editMode'
import { applyToAll, kindOf, ownStyle, resetItem, setItemStyle } from '../../customize/store'
import { baseStyle, type ItemStyle } from '../../customize/styleModel'
import { useItemLook } from '../../composables/useItemLook'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ itemKey: string; name: string; icon: string }>()
const { t } = useI18n()
useEscape(open)
const kind = computed(() => kindOf(props.itemKey))
const kindName = computed(() => t(kind.value === 'widget' ? 'shell.edit.kindWidget' : 'shell.edit.kindApp'))
const value = computed<ItemStyle>(() => ({ ...baseStyle(kind.value), ...ownStyle(props.itemKey) }))
const look = useItemLook(() => props.itemKey)
const tabs = computed(() => (['style', 'icon', 'css'] as CustomTab[]).map((v) => ({ v, label: t(`shell.edit.tabs.${v}`) })))
const set = (patch: Partial<ItemStyle>): void => setItemStyle(props.itemKey, patch)
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="scrim" :aria-label="t('shell.edit.closePanel')" @click="open = false" />
    <section class="sheet" role="dialog" aria-modal="true" :aria-label="t('shell.edit.title', { name })" data-part="customize-sheet">
      <div class="head" data-sheet-handle>
        <h2>{{ t('shell.edit.title', { name }) }}</h2>
        <button type="button" class="done" @click="open = false">{{ t('shell.edit.done') }}</button>
      </div>
      <SegPick v-model="customTab" :options="tabs" :label="t('shell.edit.tabsLabel')" block />
      <div class="pv">
        <span class="tile" :style="look.vars" aria-hidden="true">
          <img v-if="look.img" :src="look.img" alt="" :class="look.fit" :style="{ opacity: look.imgOp }">
          <Icon v-else :name="icon as IconName" :size="26" />
        </span>
        <p>{{ t('shell.edit.previewNote', { kind: kindName }) }}</p>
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
  .head { flex: none; height: 44px; display: flex; align-items: center; justify-content: space-between; }
  h2 { font-size: 16px; font-weight: var(--weight-light); letter-spacing: 2px; }
  .done { flex: none; height: 44px; padding: 0 18px; border-radius: 18px; background: var(--pill-bg); color: var(--pill-text); font-size: 13px; font-weight: var(--weight-regular); }
  .pv { display: flex; align-items: center; gap: 16px; }
  .pv p { flex: 1; font-size: 11.5px; line-height: 1.6; opacity: 0.85; }
  .tile {
    position: relative; width: 64px; height: 64px; flex: none; display: flex; align-items: center; justify-content: center; overflow: hidden;
    border: var(--it-bw, 1px) solid var(--it-bc, var(--glass-border)); border-radius: var(--it-radius, var(--radius-icon));
    background: var(--it-bg, var(--icon-bg)); box-shadow: var(--it-shadow, var(--icon-shadow)); color: var(--it-color, inherit);
  }
  .tile .cover { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .tile .center { width: 60%; height: 60%; object-fit: contain; }
  .body { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; gap: 12px; }
  .body > :deep(*) { flex-shrink: 0; }
  @container phone (max-height: 460px) { .pv { display: none; } .sheet { gap: 6px; padding: 6px 12px; } }
  .foot { flex: none; display: flex; gap: 10px; }
  .ghost, .pill { flex: 1; height: 44px; border-radius: 22px; font-size: 13px; font-weight: var(--weight-regular); }
  .ghost { border: 1px solid var(--glass-border); background: var(--ghost-bg); color: inherit; }
  .pill { background: var(--pill-bg); color: var(--pill-text); box-shadow: var(--pill-glow); }
}
</style>
