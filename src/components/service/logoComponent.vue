<script setup>
defineProps({
  compact: {
    type: Boolean,
    default: false
  }
})
</script>

<template>
  <span class="brand-mark" :class="{ 'brand-mark--compact': compact }">
    <svg class="brand-mark__seal" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="3.5" y="3.5" width="41" height="41" rx="8" />
      <path d="M15 13.5h18M15 34.5h18M16.5 14v20M31.5 14v20" />
      <path d="M17 23.8h14M24 14.5v19" />
      <circle cx="24" cy="24" r="2.4" />
    </svg>
    <span class="brand-mark__wordmark">
      <strong>国际中文<span class="brand-mark__suffix">教育</span></strong>
      <small>International Chinese</small>
    </span>
  </span>
</template>

<style scoped>
.brand-mark {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
  color: var(--color-ink);
  line-height: 1;
  vertical-align: middle;
}

.brand-mark__seal {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  overflow: visible;
  filter: drop-shadow(0 2px 6px rgba(179, 66, 52, 0.22));
}

.brand-mark__seal rect {
  fill: var(--color-cinnabar);
  stroke: var(--color-cinnabar);
  stroke-width: 2;
}

.brand-mark__seal path,
.brand-mark__seal circle {
  fill: none;
  stroke: #fffdf8;
  stroke-width: 2.1;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.brand-mark__seal circle {
  fill: #fffdf8;
  stroke-width: 0;
}

.brand-mark__wordmark {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.brand-mark__wordmark strong {
  font-family: var(--font-display);
  font-size: 1.04rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  white-space: nowrap;
}

.brand-mark__wordmark small {
  color: var(--color-ink-muted);
  font-family: var(--font-body);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  white-space: nowrap;
}

.brand-mark--compact .brand-mark__seal {
  width: 36px;
  height: 36px;
  flex-basis: 36px;
}

.brand-mark--compact .brand-mark__wordmark small {
  display: none;
}

@media (max-width: 560px) {
  .brand-mark {
    gap: 7px;
  }

  .brand-mark__seal {
    width: 36px;
    height: 36px;
    flex-basis: 36px;
  }

  .brand-mark__wordmark strong {
    font-size: 0.92rem;
    letter-spacing: 0.08em;
  }

  .brand-mark__wordmark small,
  .brand-mark__suffix {
    display: none;
  }
}
</style>
