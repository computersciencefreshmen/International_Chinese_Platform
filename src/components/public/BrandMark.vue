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
  min-width: 0;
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
  border-radius: var(--radius-sm);
  color: var(--color-cinnabar);
  background: color-mix(in srgb, currentColor 10%, transparent);
  box-shadow: 0 2px 8px rgba(179, 66, 52, 0.16);
  transform: rotate(-2deg);
  transition: transform var(--transition-fast);
}

a:hover .brand-mark__seal,
a:focus-visible .brand-mark__seal {
  transform: rotate(0deg);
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
  stroke: var(--color-surface);
}

.brand-mark__word {
  display: grid;
  min-width: 0;
  line-height: 1.1;
}

.brand-mark__word strong {
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: 0.03em;
}

.brand-mark__word small {
  margin-top: 0.25rem;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.compact .brand-mark__seal {
  width: 2.35rem;
  height: 2.35rem;
}
</style>
