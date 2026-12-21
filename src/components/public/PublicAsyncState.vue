<script setup>
defineProps({
  state: {
    type: String,
    required: true,
    validator: (value) => ['loading', 'empty', 'error'].includes(value)
  },
  title: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  actionLabel: {
    type: String,
    default: ''
  },
  compact: {
    type: Boolean,
    default: false
  }
})

defineEmits(['action'])
</script>

<template>
  <div
    class="public-state"
    :class="[`public-state--${state}`, { 'public-state--compact': compact }]"
    :role="state === 'error' ? 'alert' : 'status'"
    :aria-live="state === 'error' ? 'assertive' : 'polite'"
    :aria-busy="state === 'loading'"
  >
    <template v-if="state === 'loading'">
      <span class="public-state__loader" aria-hidden="true"></span>
      <span class="public-state__sr-only">{{ title }}</span>
      <div class="public-state__skeletons" aria-hidden="true">
        <span></span><span></span><span></span>
      </div>
    </template>

    <template v-else>
      <span class="public-state__glyph" aria-hidden="true">
        {{ state === 'error' ? '!' : '—' }}
      </span>
      <div>
        <h2>{{ title }}</h2>
        <p v-if="description">{{ description }}</p>
      </div>
      <button
        v-if="actionLabel"
        type="button"
        class="public-state__action"
        @click="$emit('action')"
      >
        {{ actionLabel }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.public-state {
  display: grid;
  min-height: 18rem;
  padding: 3rem 1.5rem;
  place-items: center;
  align-content: center;
  gap: 1rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  color: var(--color-ink);
  text-align: center;
  background:
    linear-gradient(135deg, rgba(184, 137, 54, 0.06), transparent 55%),
    var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.public-state--compact {
  min-height: 13rem;
  padding: 2rem 1.25rem;
}

.public-state__glyph {
  display: grid;
  width: 3.25rem;
  height: 3.25rem;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--color-cinnabar) 32%, transparent);
  border-radius: var(--radius-md);
  color: var(--color-cinnabar);
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 700;
  background: var(--color-danger-soft);
}

.public-state h2,
.public-state p {
  margin: 0;
}

.public-state h2 {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 700;
}

.public-state p {
  max-width: 34rem;
  margin-top: 0.55rem;
  color: var(--color-ink-muted);
  line-height: 1.7;
}

.public-state__action {
  min-height: 2.75rem;
  padding: 0.65rem 1.35rem;
  border: 0;
  border-radius: var(--radius-pill);
  color: var(--color-surface);
  font: inherit;
  font-weight: 600;
  background: var(--color-jade);
  box-shadow: 0 2px 8px rgba(36, 94, 83, 0.22);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.public-state__action:hover {
  background: var(--color-jade-hover);
  box-shadow: 0 4px 12px rgba(27, 75, 66, 0.28);
  transform: translateY(-1px);
}

.public-state__action:active {
  transform: translateY(0) scale(0.985);
}

.public-state__loader {
  width: 2.4rem;
  height: 2.4rem;
  border: 2.5px solid color-mix(in srgb, var(--color-jade) 18%, transparent);
  border-top-color: var(--color-jade);
  border-radius: 50%;
  animation: state-spin 800ms linear infinite;
}

.public-state__skeletons {
  display: grid;
  width: min(22rem, 75vw);
  gap: 0.65rem;
}

.public-state__skeletons span {
  height: 0.65rem;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: linear-gradient(
    90deg,
    var(--color-paper-warm) 25%,
    var(--color-paper-tint) 50%,
    var(--color-paper-warm) 75%
  );
  background-size: 200% 100%;
  animation: state-shimmer 1.4s ease-in-out infinite;
}

.public-state__skeletons span:nth-child(2) {
  width: 78%;
  justify-self: center;
}

.public-state__skeletons span:nth-child(3) {
  width: 52%;
  justify-self: center;
}

.public-state__sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

@keyframes state-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes state-shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .public-state__loader {
    animation-duration: 2s;
  }
  .public-state__skeletons span {
    animation: none;
  }
}
</style>
