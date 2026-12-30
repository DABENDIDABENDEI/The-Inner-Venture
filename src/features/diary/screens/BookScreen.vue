<script setup lang="ts">
// 翻開一本日記：封面、一頁一頁、最後是空白頁。下面的按鈕跟著現在這一頁變。
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { featureRoute, isUsable, loadRepo, type ShareCard } from '@/core/feature'
import { useI18n } from '@/core/i18n'
import { plainText } from '@/core/paper'
import { hush, say, speaking, unlockVoice, VoiceError, voiceReady } from '@/core/voice'
import { AppScreen, AsyncBlock, GlassButton, Icon, ModalDialog, showToast } from '@/ui'
import BookCover from '../components/BookCover.vue'
import BookSheet from '../components/BookSheet.vue'
import NextPage from '../components/NextPage.vue'
import PageTools from '../components/PageTools.vue'
import PageView from '../components/PageView.vue'
import SideNoteSheet from '../components/SideNoteSheet.vue'
import { useBook } from '../composables/useBook'
import { usePager } from '../composables/usePager'
import { cardOf, diaryRepo } from '../logic/flow'

const { t } = useI18n()
const router = useRouter()
const { query } = useRoute()
const id = String(query.with ?? '')
const { book, pages, name, fresh, loading, error, reload } = useBook(id)
const box = ref<HTMLElement>()
const { at, go, step, open, onScroll, keep } = usePager(box)
const page = computed(() => pages.value[at.value - 1])
const sheet = ref(false)
const noting = ref(false)
const removing = ref(false)
const last = computed(() => pages.value.length + 1)

/** 先翻到指定的、還沒看過的那一頁；都看過了就停在最後寫的那頁，空的本子停在封面。 */
watch([book, box], async () => {
  if (!book.value || !box.value) return
  const wanted = pages.value.findIndex((p) => p.id === query.page)
  const unread = pages.value.findIndex((p) => p.by === 'him' && !p.read)
  await open((wanted >= 0 ? wanted : unread >= 0 ? unread : pages.value.length - 1) + 1)
}, { immediate: true, flush: 'post' })
watch(page, async (p) => { if (p?.by === 'him' && !p.read) await (await diaryRepo()).seen(p.id) }, { immediate: true })
/** 他寫好時你正停在空白頁：翻到他剛寫的那一頁。刪掉一頁時留在原地。 */
watch(() => pages.value.length, async (now, before) => {
  const waiting = at.value === before + 1
  await nextTick()
  if (now < before) keep()
  else if (waiting) go(now)
})
const spin = new ResizeObserver(keep)
onMounted(() => { if (box.value) spin.observe(box.value) })
watch(box, (el) => { if (el) spin.observe(el) })
onBeforeUnmount(() => { spin.disconnect(); if (speaking.value.startsWith('diary-')) hush() })

async function read(): Promise<void> {
  if (!page.value) return
  const key = `diary-${page.value.id}`
  if (speaking.value === key) return hush()
  unlockVoice()
  try { await say(plainText(page.value.text), { who: id, id: key }) } catch (err) { showToast(t(`common.voice.${err instanceof VoiceError ? err.code : 'play'}`), 'error') }
}
async function talk(): Promise<void> {
  if (!page.value) return
  try {
    const chat = await loadRepo<{ shareTo(id: string, card: ShareCard): Promise<string> }>('chat')
    const room = await chat.shareTo(id, cardOf(page.value, at.value, name.value))
    await router.push(featureRoute('chat', 'room', { id: room, ask: '1' }))
  } catch { showToast(t('common.error'), 'error') }
}
async function remove(): Promise<void> {
  try { if (page.value) await (await diaryRepo()).removePage(page.value.id) } catch { showToast(t('common.error'), 'error') }
}
</script>

<template>
  <AppScreen screen="diary-book" feature="diary" :title="book?.title || t('diary.with', { name })" back-to="/app/diary/home" :scroll="false">
    <template #end><GlassButton v-if="book" variant="round" :aria-label="t('diary.settings.title')" @click="sheet = true"><Icon name="more" :size="22" /></GlassButton></template>
    <AsyncBlock :loading="loading" :error="error" :empty="!book" @retry="reload">
      <div v-if="book" ref="box" class="pager" data-part="pager" tabindex="0" :aria-label="book.title || name" @scroll.passive="onScroll" @keydown.right.prevent="step(1)" @keydown.left.prevent="step(-1)">
        <section class="leaf front"><div class="in"><button type="button" class="lid" :aria-label="t('diary.open')" @click="go(1)"><BookCover :book="book" :name="name" :sticker-size="76" /></button></div></section>
        <section v-for="(p, i) in pages" :key="p.id" class="leaf" :data-page="p.id" :inert="at !== i + 1"><div class="in"><PageView :page="p" :book="book" :n="i + 1" :name="name" @unfold="diaryRepo().then((r) => r.seen(p.id, true))" /></div></section>
        <section class="leaf" :inert="at !== last"><div class="in"><NextPage :book="book" :name="name" :fresh="fresh.length" /></div></section>
      </div>
    </AsyncBlock>
    <template #bottom>
      <PageTools v-if="book" :page="page" :at="at" :last="last" :name="name" :reading="speaking === `diary-${page?.id}`" :voice="voiceReady()" :chat="isUsable('chat')" @step="step" @read="read" @note="noting = true" @talk="talk" @remove="removing = true" />
    </template>
    <BookSheet v-if="book" v-model:open="sheet" :book="book" :name="name" />
    <SideNoteSheet v-if="page" v-model:open="noting" :page="page" />
    <ModalDialog v-model:open="removing" :title="t('diary.removePage')" danger @confirm="remove" />
  </AppScreen>
</template>

<style scoped>
@layer features {
  /* 紙要能滑到螢幕邊，影子也不會被切掉；留白改由每一頁自己留。 */
  [data-screen='diary-book'] > :deep(.body) { margin-inline: calc(var(--edge) * -1); }
  .pager { height: 100%; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none; outline-offset: -3px; }
  .pager::-webkit-scrollbar { display: none; }
  .leaf { flex: 0 0 100%; min-width: 0; height: 100%; scroll-snap-align: start; scroll-snap-stop: always; view-timeline: --leaf inline; }
  .in { height: 100%; overflow-y: auto; overscroll-behavior-y: contain; scrollbar-width: none; padding: 14px var(--edge) 22px; }
  .in::-webkit-scrollbar { display: none; }
  /* 翻的時候，下一頁從右邊蓋上來，這一頁慢慢退到下面。不支援的瀏覽器就是一般的左右滑動。 */
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) { .in { animation: under linear both; animation-timeline: --leaf; animation-range: exit 0% exit 100%; } }
  }
  @keyframes under { 85% { opacity: 0.35; } to { transform: translateX(76%) scale(0.97); opacity: 0; } }
  .front .in { display: grid; place-items: center; }
  .lid { width: min(72%, 270px); }
  @container phone (min-width: 700px) { .in { padding-inline: max(var(--edge), calc(50% - 310px)); } }
}
</style>
