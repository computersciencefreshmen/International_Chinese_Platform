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
  border: 1px solid var(--public-line, #d8d3c7);
  border-radius: var(--public-radius-lg, 1.5rem);
  color: var(--public-ink, #102a2f);
  text-align: center;
  background:
    linear-gradient(135deg, rgba(184, 138, 59, 0.05), transparent 52%),
    var(--public-surface, #fffdf7);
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
  border: 1px solid color-mix(in srgb, var(--public-vermilion) 35%, transparent);
  border-radius: 1rem;
  color: var(--public-vermilion, #b64738);
  font-family: var(--public-display-font);
  font-size: 1.1rem;
  background: color-mix(in srgb, var(--public-vermilion) 7%, transparent);
}

.public-state h2,
.public-state p {
  margin: 0;
}

.public-state h2 {
  font-family: var(--public-display-font);
  font-size: 1.25rem;
}

.public-state p {
  max-width: 34rem;
  margin-top: 0.55rem;
  color: var(--public-muted, #435658);
  line-height: 1.7;
}

.public-state__action {
  min-height: 2.75rem;
  padding: 0.7rem 1.25rem;
  border: 0;
  border-radius: 999px;
  color: #fff;
  font: inherit;
  font-weight: 750;
  background: var(--public-jade, #2b665a);
  cursor: pointer;
  transition:
    background-color var(--transition-fast, 160ms ease),
    transform var(--transition-fast, 160ms ease);
}

.public-state__action:hover {
  background: var(--color-ink-soft, #173a40);
  transform: translateY(-1px);
}

.public-state__loader {
  width: 2.4rem;
  height: 2.4rem;
  border: 2px solid color-mix(in srgb, var(--public-jade) 20%, transparent);
  border-top-color: var(--public-jade, #2f746b);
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
  border-radius: 999px;
  background: #e9e4da;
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

@media (prefers-reduced-motion: reduce) {
  .public-state__loader {
    animation-duration: 2s;
  }
}
</style>
