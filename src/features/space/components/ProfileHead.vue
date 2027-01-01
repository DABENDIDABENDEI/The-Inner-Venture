<script setup lang="ts">
// 主頁的開頭，自己和別人共用：滿版封面、頭像壓在封面上、右邊放按鈕（actions），下面是名字、一句話和數字。數字可以點的（link）會送出 stat。
import { computed } from 'vue'
import { useAssetUrl } from '@/core/assets'
import { Icon } from '@/ui'

export interface Stat { id: string; n: number; label: string; link?: boolean }
/** coverLabel：點封面可以換，按鈕要唸什麼。 */
const props = defineProps<{ name: string; cover: string; coverId?: string; coverLabel?: string; stats: Stat[] }>()
const emit = defineEmits<{ stat: [id: string]; cover: [] }>()
const url = useAssetUrl(() => props.coverId)
const bg = computed(() => (url.value ? `center / cover url("${url.value}")` : props.cover))
</script>

<template>
  <section class="hero" data-part="space-hero">
    <component :is="coverLabel ? 'button' : 'div'" :type="coverLabel ? 'button' : undefined" class="cover" data-part="space-cover" :aria-label="coverLabel" :style="{ background: bg }" @click="coverLabel && emit('cover')"><span v-if="coverLabel" class="swap"><Icon name="image" :size="15" />{{ coverLabel }}</span></component>
    <div class="row"><div class="ava"><slot name="avatar" /></div><div class="acts"><slot name="actions" /></div></div>
    <div class="info">
      <p class="name">{{ name }}</p>
      <slot name="bio" />
      <div class="stats"><component :is="s.link ? 'button' : 'span'" v-for="s in stats" :key="s.id" class="stat" :type="s.link ? 'button' : undefined" :data-stat="s.id" @click="s.link && emit('stat', s.id)"><b>{{ s.n }}</b>{{ s.label }}</component></div>
    </div>
  </section>
</template>

<style scoped>
@layer features {
  /* 封面大概佔畫面的三分之一，頭像壓在下緣。 */
  .cover { position: relative; display: block; width: 100%; height: clamp(168px, 36cqh, 320px); border-bottom: 1px solid var(--hairline); }
  .swap { position: absolute; top: 12px; right: 12px; height: 32px; display: inline-flex; align-items: center; gap: 5px; padding-inline: 11px; border-radius: 16px; background: color-mix(in srgb, var(--read-bg) 84%, transparent); font-size: 12.5px; }
  .row { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-top: -42px; padding-inline: 16px; }
  .ava { flex: none; border: 3px solid rgb(var(--paper-base-rgb) / 0.95); border-radius: 50%; }
  .acts { min-width: 0; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
  .info { padding: 8px 16px 10px; }
  .name { font-size: 20px; line-height: 1.4; letter-spacing: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stats { display: flex; flex-wrap: wrap; gap: 0 22px; margin-top: 4px; }
  .stat { min-height: 36px; display: inline-flex; align-items: baseline; gap: 5px; padding-top: 6px; font-size: 13px; line-height: 1.6; }
  .stat b { font-size: 17px; font-weight: var(--weight-regular); }
  button.stat:hover { color: var(--accent); }
}
</style>
