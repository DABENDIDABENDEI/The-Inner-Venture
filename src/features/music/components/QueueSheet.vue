<script setup lang="ts">
// 播放清單：點一首就播，叉叉拿掉，最上面換播放順序。
import { nextTick, ref, watch } from 'vue'
import { useI18n } from '@/core/i18n'
import { BottomSheet, EmptyState, GlassButton, Icon } from '@/ui'
import { usePlayback } from '../composables/usePlayback'
import IconBtn from './IconBtn.vue'

const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const pb = usePlayback()
const list = ref<HTMLElement>()
/** 打開時直接看到正在播的那首。 */
watch(open, async (on) => {
  if (!on) return
  await nextTick()
  list.value?.querySelector('[data-state=current]')?.scrollIntoView({ block: 'center' })
})
const MODE_ICONS = { list: 'repeat', one: 'repeat-one', shuffle: 'shuffle' } as const
</script>

<template>
  <BottomSheet v-model:open="open" :title="t('music.queue')">
    <EmptyState v-if="!pb.queue.value.tracks.length" :text="t('music.queueSheet.empty')" />
    <template v-else>
      <button type="button" class="mode" @click="pb.nextMode()"><Icon :name="MODE_ICONS[pb.queue.value.mode]" :size="18" />{{ t(`music.mode.${pb.queue.value.mode}`) }}</button>
      <ul ref="list" class="list">
        <li v-for="(x, i) in pb.queue.value.tracks" :key="x.id" class="row" :data-state="i === pb.queue.value.index ? 'current' : undefined">
          <button type="button" class="main" :aria-label="t('music.song.play', { title: x.title })" @click="pb.jump(i)"><span class="name">{{ x.title }}</span><span class="who">{{ x.artist }}</span></button>
          <IconBtn icon="close" :size="16" :label="t('music.queueSheet.drop', { title: x.title })" @click="pb.drop(x.id)" />
        </li>
      </ul>
    </template>
    <template v-if="pb.queue.value.tracks.length" #actions><GlassButton variant="ghost" block @click="pb.clear()">{{ t('music.queueSheet.clear') }}</GlassButton></template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .mode { min-height: 40px; display: flex; align-items: center; gap: 8px; font-size: 13px; color: inherit; opacity: 0.85; }
  .list { display: flex; flex-direction: column; }
  .row { display: flex; align-items: center; min-height: 48px; border-bottom: 1px solid var(--hairline); content-visibility: auto; contain-intrinsic-size: auto 48px; }
  .row:last-child { border-bottom: 0; }
  .main { flex: 1; min-width: 0; min-height: 48px; display: flex; align-items: baseline; gap: 8px; padding-block: 14px; color: inherit; text-align: start; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14.5px; }
  .who { flex: 0 1 auto; min-width: 60px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; opacity: 0.75; }
  [data-state='current'] .name, [data-state='current'] .who { color: var(--accent); }
}
</style>
