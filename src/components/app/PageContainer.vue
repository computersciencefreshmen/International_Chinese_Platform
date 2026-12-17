<script setup>
defineProps({
  fluid: {
    type: Boolean,
    default: false
  },
  padded: {
    type: Boolean,
    default: true
  }
})
</script>

<template>
  <div
    class="page-container"
    :class="{
      'page-container--fluid': fluid,
      'page-container--flush': !padded
    }"
  >
    <slot />
  </div>
</template>

<style scoped>
.page-container {
  width: 100%;
  max-width: var(--content-max);
  min-width: 0;
  flex: 1;
  margin-inline: auto;
  padding: clamp(14px, 2.2vw, 28px);
}

.page-container--fluid {
  max-width: none;
}

.page-container--flush {
  padding: 0;
}

@media (max-width: 640px) {
  .page-container {
    padding: 12px;
  }

  .page-container--flush {
    padding: 0;
  }
}
</style>
