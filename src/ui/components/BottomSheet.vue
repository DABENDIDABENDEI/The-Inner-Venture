<script setup lang="ts">
import OverlayLayer from './OverlayLayer.vue'
// 底部抽屜，寬螢幕時置中。
// dirty：有還沒存的修改。這時點外面、「關閉」、Esc、下滑或返回都會先問；選「保存」時送出 save，由使用的人存完自己關。
import { computed, ref } from 'vue'
import { useI18n } from '@/core/i18n'
import { useEscape } from '../composables/useEscape'
import UnsavedDialog from './UnsavedDialog.vue'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ title?: string; dirty?: boolean; saveText?: string }>()
const emit = defineEmits<{ save: []; discard: [] }>()
const { t } = useI18n()
const asking = ref(false)
/** 使用者要關掉時都走這裡；程式自己把 open 設成 false（例如存好了）不會問。 */
const layer = computed({
  get: () => open.value,
  set: (v) => {
    if (!v && props.dirty) asking.value = true
    else open.value = v
  },
})
useEscape(layer)
function discard(): void {
  emit('discard')
  open.value = false
}
</script>

<template>
  <OverlayLayer v-if="open">
    <div class="scrim" @click.self="layer = false">
      <section data-part="sheet" class="sheet" role="dialog" aria-modal="true" :aria-label="title">
        <span class="grip" data-sheet-handle aria-hidden="true" />
        <header v-if="title" class="head" data-sheet-handle>
          <h2 class="title">{{ title }}</h2>
          <button type="button" class="close" @click="layer = false">{{ t('common.close') }}</button>
        </header>
        <div class="body"><slot /></div>
        <footer v-if="$slots.actions"><slot name="actions" /></footer>
      </section>
    </div>
    <UnsavedDialog v-model:open="asking" :save-text="saveText" @save="emit('save')" @discard="discard" />
  </OverlayLayer>
</template>

<style scoped>
@layer components {
  .scrim { position: fixed; inset: 0; z-index: 50; background: var(--scrim); display: flex; align-items: flex-end; }
  .sheet {
    width: min(100%, 620px); margin-inline: auto; max-height: min(86%, calc(100% - var(--safe-top))); display: flex; flex-direction: column;
    padding: 8px 20px calc(20px + var(--safe-bottom)); border-radius: 28px 28px 0 0;
    border: 1px solid var(--glass-border); border-bottom: 0; background: var(--glass-solid);
    box-shadow: var(--glass-shadow); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
  }
  .grip { flex: none; padding: 6px; width: 52px; height: 16px; background-clip: content-box; margin: 0 auto 4px; border-radius: 2px; background-color: var(--hairline); }
  footer { flex: none; padding-top: 8px; }
  .head { flex: none; display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 16px; font-weight: var(--weight-regular); letter-spacing: 2px; }
  .close { flex: none; min-width: 44px; min-height: 44px; padding: 0 4px; font-size: 13px; opacity: 0.85; }
  /* 內容延伸到抽屜邊緣，捲軸落在右邊的留白裡：不擠輸入框，輸入框也和下面的按鈕對齊。 */
  .body {
    overscroll-behavior: contain; overflow-y: auto; min-height: 0; scrollbar-gutter: stable;
    --bleed: 20px; --bleed-end: calc(20px - var(--scrollbar, 0px)); margin-inline: -20px; padding-inline: var(--bleed) var(--bleed-end);
  }
}
</style>
