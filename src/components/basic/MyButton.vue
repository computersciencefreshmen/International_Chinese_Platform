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
  border-radius: 999px;
  padding: 0 18px;
  font: inherit;
  font-weight: 650;
  line-height: 1.2;
  cursor: pointer;
  transition:
    transform 160ms ease,
    border-color 160ms ease,
    background-color 160ms ease,
    box-shadow 160ms ease;
}

.app-button:hover:not(:disabled) {
  transform: translateY(-1px);
}

.app-button:focus-visible {
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 3px;
}

.app-button:disabled {
  cursor: not-allowed;
  opacity: 0.56;
  transform: none;
}

.app-button--default {
  border-color: #cad3d1;
  color: #173a40;
  background: #fffdf7;
}

.app-button--default:hover:not(:disabled) {
  border-color: #2f746b;
  background: #f5f1e8;
}

.app-button--primary,
.app-button--success {
  color: #fffdf7;
  background: #173a40;
  box-shadow: 0 7px 18px rgba(16, 42, 47, 0.16);
}

.app-button--primary:hover:not(:disabled),
.app-button--success:hover:not(:disabled) {
  background: #2f746b;
}

.app-button--warning {
  color: #102a2f;
  background: #e7c98f;
}

.app-button--danger {
  color: #fffdf7;
  background: #b64738;
}

.app-button--danger:hover:not(:disabled) {
  background: #96392e;
}

.app-button--small {
  min-height: 44px;
  padding-inline: 14px;
  font-size: 0.875rem;
}

.app-button--medium {
  font-size: 0.9375rem;
}

.app-button--large {
  min-height: 48px;
  padding-inline: 22px;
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
  clip: rect(0, 0, 0, 0);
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
