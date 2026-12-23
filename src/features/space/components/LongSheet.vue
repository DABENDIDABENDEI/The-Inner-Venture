<script setup lang="ts">
// 動態是一整張連著的紙：手機貼滿螢幕兩邊，電腦置中一欄，讀起來一行不會太長。底是實心的，桌布不會從字後面透出來。
</script>

<template>
  <div class="sheet"><slot /></div>
</template>

<style scoped>
@layer features {
  .sheet { position: relative; min-height: calc(100% + var(--foot)); padding-bottom: 96px; background: var(--read-bg); text-shadow: none; }
  .sheet :deep([data-part='avatar']) { border-color: var(--hairline); box-shadow: none; }
  @container phone (min-width: 700px) {
    .sheet { width: min(100% - 40px, 620px); min-height: 0; margin: 16px auto 24px; border: 1px solid var(--hairline); border-radius: 24px; overflow: hidden; }
  }
}
</style>
