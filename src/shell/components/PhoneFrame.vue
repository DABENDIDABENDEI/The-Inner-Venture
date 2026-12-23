<template>
  <div class="stage">
    <div class="phone" data-part="phone">
      <slot />
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .stage { height: 100%; width: 100%; padding-inline: var(--safe-left) var(--safe-right); }
  .phone { position: relative; height: 100%; width: 100%; overflow: hidden; transform: translateZ(0); container: phone / size; }
}
</style>
