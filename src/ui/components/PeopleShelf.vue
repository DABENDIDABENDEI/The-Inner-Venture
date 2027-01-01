<script setup lang="ts">
// 一架子的人：look=cover 是一排四張的封面，look=row 是一列一位、看得到簡介和標籤。
// picking：在整理，點了是選取；不然有 to 就前往，沒有就送出 pick。
import type { RouteLocationRaw } from 'vue-router'
import type { Person } from '@/core/identity'
import Icon from './Icon.vue'
import PersonCover from './PersonCover.vue'

export type ShelfLook = 'cover' | 'row'
const props = defineProps<{ people: Person[]; look: ShelfLook; to?: (p: Person) => RouteLocationRaw; picking?: boolean; picked?: string[]; current?: string }>()
const emit = defineEmits<{ pick: [id: string] }>()
const has = (id: string): boolean => !!props.picked?.includes(id)
</script>

<template>
  <div class="shelf" :class="look" data-part="people-shelf">
    <article v-for="p in people" :key="p.id" class="one" :data-state="picking ? (has(p.id) ? 'picked' : 'idle') : p.id === current ? 'current' : undefined" :data-person="p.id">
      <component
        :is="to && !picking ? 'RouterLink' : 'button'" class="hit" :to="to && !picking ? to(p) : undefined" :type="to && !picking ? undefined : 'button'"
        :role="picking ? 'checkbox' : undefined" :aria-checked="picking ? has(p.id) : undefined" @click="(picking || !to) && emit('pick', p.id)"
      >
        <span class="art">
          <PersonCover class="pic" :person="p" />
          <span v-if="p.pinned" class="pin"><Icon name="star" :size="13" /></span>
          <span v-if="picking" class="tick"><Icon v-if="has(p.id)" name="check" :size="15" :stroke-width="2.6" /></span>
        </span>
        <span class="txt">
          <span class="name">{{ p.name }}</span>
          <template v-if="look === 'row'">
            <slot name="sub" :person="p" />
            <span v-if="p.note" class="note">{{ p.note }}</span>
            <span v-if="p.tags?.length" class="tags"><span v-for="x in p.tags" :key="x">{{ x }}</span></span>
          </template>
        </span>
      </component>
      <div v-if="look === 'row' && !picking && $slots.end" class="end"><slot name="end" :person="p" /></div>
    </article>
  </div>
</template>

<style scoped>
@layer components {
  .cover { display: grid; grid-template-columns: repeat(auto-fill, minmax(clamp(68px, 12cqw, 128px), 1fr)); gap: 14px 9px; }
  .row { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 10px; }
  .one { position: relative; min-width: 0; content-visibility: auto; contain-intrinsic-size: auto 120px; }
  .hit { width: 100%; display: flex; flex-direction: column; gap: 6px; color: inherit; text-align: center; text-decoration: none; border-radius: 16px; }
  .art { position: relative; flex: none; width: 100%; aspect-ratio: 3 / 4; }
  .pic { width: 100%; height: 100%; border: 1px solid rgb(var(--ink-rgb) / 0.35); border-radius: 14px; box-shadow: 0 5px 14px -8px var(--portrait-shade); }
  .pin, .tick { position: absolute; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; }
  .pin { top: 5px; left: 5px; background: var(--portrait-shade); color: var(--portrait-ink); }
  .pin :deep(svg) { fill: currentColor; }
  .tick { right: 5px; bottom: 5px; border: 2px solid var(--portrait-ink); background: var(--portrait-shade); color: var(--pill-text); }
  .one[data-state='picked'] .tick { background: var(--pill-bg); }
  .art::after { content: ''; position: absolute; inset: 0; border-radius: 14px; pointer-events: none; }
  .one:is([data-state='picked'], [data-state='current']) .art::after { border: 3px solid var(--accent); }
  .name { font-size: 13px; line-height: 1.35; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .txt { min-width: 0; display: flex; flex-direction: column; }
  .row .one { display: flex; align-items: center; border: 1px solid var(--row-border); border-radius: 20px; background: var(--row-bg); }
  .row .one[data-state='current'], .row .one[data-state='picked'] { border-color: var(--accent); }
  .row .hit { flex: 1; min-width: 0; flex-direction: row; align-items: flex-start; gap: 13px; padding: 10px; text-align: start; }
  .row .art { width: 62px; }
  .row .txt { flex: 1; gap: 4px; padding-top: 2px; }
  .row .name { font-size: 15.5px; }
  .note { font-size: 13px; line-height: 1.55; color: var(--text-soft); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .tags { display: flex; flex-wrap: wrap; gap: 4px; max-height: 46px; margin-top: 2px; overflow: hidden; }
  .tags > span { padding: 0 8px; border: 1px solid var(--ghost-border); border-radius: 10px; font-size: 11.5px; line-height: 19px; }
  .end { flex: none; padding-inline-end: 10px; }
  @media (hover: hover) { .hit:hover .name { text-decoration: underline; text-underline-offset: 3px; } }
}
</style>
