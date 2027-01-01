<script setup lang="ts">
// 桌上的一支手機：螢幕亮著，看得到時間和最近一則通知。捲到了才讀內容，角色再多也不會一次全讀。
import { computed, onMounted, onUnmounted, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from '@/core/i18n'
import type { Person } from '@/core/identity'
import { heldPhone, readPhone, type Held } from '../composables/usePhone'
import { secretCount } from '../logic/secrets'
import { toneOf } from '../logic/wall'
import HisWall from './HisWall.vue'

const props = defineProps<{ person: Person; time: string; lifting?: boolean }>()
const { t } = useI18n()
const el = useTemplateRef<HTMLElement>('el')
const held = shallowRef<Held | undefined>(heldPhone(props.person.id))
const notice = computed(() => held.value?.info.notices[0])
const count = computed(() => {
  const { found, all } = held.value ? secretCount(held.value.phone) : { found: 0, all: 0 }
  return all ? t('his-phone.found.count', { n: found, all }) : ''
})
let watcher: IntersectionObserver | undefined
async function read(): Promise<void> {
  try { held.value = await readPhone(props.person) } catch (err) { console.warn('[his-phone] tile failed', err) }
}
onMounted(() => {
  watcher = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    watcher?.disconnect()
    void read()
  }, { rootMargin: '300px' })
  watcher.observe(el.value!)
})
onUnmounted(() => watcher?.disconnect())
</script>

<template>
  <button ref="el" type="button" class="one" :data-person="person.id" :data-lifting="lifting || undefined">
    <span class="phone" :data-tone="toneOf(person.id, held?.phone.look)">
      <HisWall v-if="held" :id="person.id" :look="held.phone.look" />
      <span class="time" aria-hidden="true">{{ time }}</span>
      <span v-if="notice" class="notice"><b>{{ notice.from }}</b>{{ notice.text }}</span>
      <i class="line" />
    </span>
    <span class="name">{{ person.name }}</span><span class="count">{{ count }}</span>
  </button>
</template>

<style scoped>
@layer features {
  .one { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; color: inherit; transition: transform 0.25s cubic-bezier(.2, .8, .2, 1); container-type: inline-size; }
  .phone { position: relative; width: 100%; aspect-ratio: 9 / 18.6; margin-bottom: 8px; padding: 0 6cqw; display: flex; flex-direction: column; align-items: center; overflow: hidden; border: clamp(3px, 2.6cqw, 4px) solid var(--his-frame); border-radius: 16cqw; background: var(--his-near); color: rgb(var(--his-ink-rgb)); box-shadow: 0 18px 26px -18px rgb(var(--his-shade-rgb) / 0.65); }
  .phone > :not([data-part='his-wall']) { position: relative; z-index: 1; }
  .time { margin-top: 18cqw; font-size: 23cqw; font-weight: var(--weight-light); line-height: 1.1; font-variant-numeric: tabular-nums; }
  .notice { width: 100%; max-height: calc(14px + 5.6em); margin-top: auto; padding: 7px 8px; border-radius: 12px; font-size: 11.5px; line-height: 1.4; text-align: start; background: rgb(var(--his-ink-rgb) / 0.24); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
  .notice b { display: block; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .line { width: 26%; height: 3px; margin: 10px 0 8px; border-radius: 2px; background: currentColor; opacity: 0.8; }
  .line:first-of-type { margin-top: auto; }
  .notice + .line { margin-top: 10px; }
  .name { max-width: 100%; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .count { min-height: 1.5em; font-size: 12px; line-height: 1.5; color: var(--text-soft); }
  .one:hover { transform: translateY(-5px); }
  .one:active, .one[data-lifting] { transform: scale(1.05) translateY(-8px); }
}
</style>
