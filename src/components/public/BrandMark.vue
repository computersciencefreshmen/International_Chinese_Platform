<script setup>
defineProps({
  compact: {
    type: Boolean,
    default: false
  }
})
</script>

<template>
  <span class="brand-mark" :class="{ compact }" aria-hidden="true">
    <span class="brand-mark__seal">
      <svg viewBox="0 0 48 48" role="presentation">
        <rect x="3" y="3" width="42" height="42" rx="10" />
        <path d="M14 13h20M14 24h20M14 35h20M18 13v22M30 13v22" />
        <path d="m14 24 4-4 6 7 6-7 4 4" />
      </svg>
    </span>
    <span v-if="!compact" class="brand-mark__word">
      <strong>{{ $t('public.brand.name') }}</strong>
      <small>{{ $t('public.brand.tagline') }}</small>
    </span>
  </span>
</template>

<style scoped>
.brand-mark {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  color: inherit;
}

.brand-mark__seal {
  display: grid;
  width: 2.65rem;
  height: 2.65rem;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 0.7rem;
  color: var(--public-vermilion, #b64738);
  background: color-mix(in srgb, currentColor 8%, transparent);
  transform: rotate(-2deg);
}

.brand-mark__seal svg {
  width: 2.15rem;
  height: 2.15rem;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2.5;
}

.brand-mark__seal rect {
  fill: currentColor;
  stroke: none;
}

.brand-mark__seal path {
  stroke: var(--public-surface, #fffdf7);
}

.brand-mark__word {
  display: grid;
  line-height: 1.1;
}

.brand-mark__word strong {
  font-family: var(--public-display-font);
  font-size: 1.05rem;
  letter-spacing: 0.04em;
}

.brand-mark__word small {
  margin-top: 0.28rem;
  color: var(--public-muted, #62757a);
  font-size: 0.68rem;
  font-weight: 650;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.compact .brand-mark__seal {
  width: 2.35rem;
  height: 2.35rem;
}
</style>
