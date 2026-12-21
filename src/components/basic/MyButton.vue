<script setup>
import { computed } from 'vue'

const props = defineProps({
  type: {
    type: String,
    default: 'default',
    validator: (value) =>
      ['default', 'primary', 'success', 'warning', 'danger'].includes(value)
  },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value)
  },
  nativeType: {
    type: String,
    default: 'button',
    validator: (value) => ['button', 'submit', 'reset'].includes(value)
  },
  disabled: {
    type: Boolean,
    default: false
  },
  loading: {
    type: Boolean,
    default: false
  },
  ariaLabel: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['click'])

const buttonClass = computed(() => [
  'app-button',
  `app-button--${props.type}`,
  `app-button--${props.size}`
])

const handleClick = (event) => {
  if (props.disabled || props.loading) return
  emit('click', event)
}
</script>

<template>
  <button
    :type="nativeType"
    :class="buttonClass"
    :disabled="disabled || loading"
    :aria-label="ariaLabel || undefined"
    :aria-busy="loading ? 'true' : undefined"
    @click="handleClick"
  >
    <span v-if="loading" class="loading-spinner" aria-hidden="true"></span>
    <span :class="{ 'sr-only': loading }"><slot /></span>
  </button>
</template>

<style scoped>
.app-button {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  padding: 0 20px;
  font: inherit;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 0.01em;
  cursor: pointer;
  transition:
    transform var(--transition-fast),
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.app-button:hover:not(:disabled) {
  transform: translateY(-1px);
}

.app-button:active:not(:disabled) {
  transform: translateY(0) scale(0.985);
}

.app-button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}

.app-button:disabled {
  cursor: not-allowed;
  opacity: 0.56;
  transform: none;
  box-shadow: none;
}

.app-button--default {
  border-color: var(--color-line-strong);
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.app-button--default:hover:not(:disabled) {
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
  background: var(--color-paper-tint);
}

.app-button--primary,
.app-button--success {
  border-color: var(--color-ink-soft);
  color: #fffdf8;
  background: var(--color-ink-soft);
  box-shadow: 0 4px 14px rgba(15, 38, 43, 0.16);
}

.app-button--primary:hover:not(:disabled),
.app-button--success:hover:not(:disabled) {
  border-color: var(--color-jade);
  background: var(--color-jade);
  box-shadow: 0 8px 20px rgba(36, 94, 83, 0.22);
}

.app-button--warning {
  border-color: rgba(184, 137, 54, 0.45);
  color: var(--color-ink);
  background: var(--color-gold-soft);
}

.app-button--warning:hover:not(:disabled) {
  border-color: var(--color-gold-ink);
  background: #f2e5c6;
}

.app-button--danger {
  border-color: var(--color-cinnabar);
  color: #fffdf8;
  background: var(--color-cinnabar);
  box-shadow: 0 4px 14px rgba(179, 66, 52, 0.18);
}

.app-button--danger:hover:not(:disabled) {
  border-color: var(--color-cinnabar-hover);
  background: var(--color-cinnabar-hover);
}

.app-button--small {
  min-height: 44px;
  padding-inline: 15px;
  font-size: 0.875rem;
}

.app-button--medium {
  font-size: 0.9375rem;
}

.app-button--large {
  min-height: 48px;
  padding-inline: 24px;
  font-size: 1rem;
}

.loading-spinner {
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  clip-path: inset(50%);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-button {
    transition: none;
  }

  .loading-spinner {
    animation-duration: 1.4s;
  }
}
</style>
