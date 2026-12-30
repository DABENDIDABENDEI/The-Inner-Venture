<script setup lang="ts">
// 選成員：發起群聊和添加成員共用。一格一位，點一下選起來；發起群聊時可以順便取名。
import { computed, ref, shallowRef, watch } from 'vue'
import { featureRoute, isUsable } from '@/core/feature'
import { listCharacters, type CharacterSummary } from '@/core/identity'
import { useI18n } from '@/core/i18n'
import { AvatarBlob, BottomSheet, EmptyState, GlassButton, Icon, showToast, TextField } from '@/ui'
import { MOST } from '../logic/group'

const open = defineModel<boolean>('open', { required: true })
/** inside：已經在群裡的，不能取消；least：至少要新選幾位；naming：發起群聊。 */
const props = withDefaults(defineProps<{ inside?: string[]; least?: number; naming?: boolean; busy?: boolean }>(), { inside: () => [], least: 1 })
const emit = defineEmits<{ done: [ids: string[], name: string] }>()
const { t } = useI18n()
const cards = shallowRef<CharacterSummary[]>([])
const picked = ref<string[]>([])
const name = ref('')
const title = computed(() => t(props.naming ? 'chat.group.start' : 'chat.group.add'))
watch(open, async (on) => {
  if (!on) return
  picked.value = []
  name.value = ''
  cards.value = await listCharacters().catch(() => [])
})
function toggle(id: string): void {
  if (picked.value.includes(id)) picked.value = picked.value.filter((x) => x !== id)
  else if (picked.value.length + props.inside.length >= MOST) showToast(t('chat.group.full', { n: MOST }), 'error')
  else picked.value.push(id)
}
</script>

<template>
  <BottomSheet v-model:open="open" :title="title">
    <EmptyState v-if="!cards.length" :text="t('chat.noCards')">
      <RouterLink v-if="isUsable('character')" :to="featureRoute('character', 'edit')">{{ t('chat.writeCard') }}</RouterLink>
    </EmptyState>
    <template v-else>
      <TextField v-if="naming" v-model="name" :label="t('chat.group.name')" :placeholder="t('chat.group.nameAsk')" />
      <div class="grid" role="group" :aria-label="t('chat.group.pick')">
        <button
          v-for="c in cards" :key="c.id" type="button" role="checkbox" class="who" :data-pick="c.id" :disabled="inside.includes(c.id)"
          :aria-checked="inside.includes(c.id) || picked.includes(c.id)" :aria-label="t('chat.group.pickAs', { name: c.name })" @click="toggle(c.id)"
        >
          <span class="pic"><AvatarBlob :seed="c.seed" :asset-id="c.avatarId" :size="58" shape="round" /><i v-if="inside.includes(c.id) || picked.includes(c.id)" class="tick"><Icon name="check" :size="14" :stroke-width="2.6" /></i></span>
          <span class="name">{{ c.name }}</span>
        </button>
      </div>
    </template>
    <template v-if="cards.length" #actions>
      <p v-if="picked.length < least" class="need">{{ t('chat.group.least', { n: least }) }}</p>
      <GlassButton block data-act="done" :disabled="busy || picked.length < least" @click="emit('done', [...picked], name.trim())">{{ t('chat.group.done', { n: picked.length }) }}</GlassButton>
    </template>
  </BottomSheet>
</template>

<style scoped>
@layer features {
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 16px 8px; padding: 14px 0; }
  .who { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 13.5px; }
  .who:disabled { opacity: 0.55; }
  .pic { position: relative; border-radius: 50%; }
  .who[aria-checked='true'] .pic { outline: 2px solid var(--accent); outline-offset: 2px; }
  .tick { position: absolute; right: -3px; bottom: -3px; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; background: var(--pill-bg); color: var(--pill-text); }
  .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .need { margin-bottom: 8px; text-align: center; font-size: 12.5px; color: var(--text-soft); }
}
</style>
