<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = defineProps({
  isVisible: {
    type: Boolean,
    required: true
  },
  closeOnBackdrop: {
    type: Boolean,
    default: true
  },
  cancelText: {
    type: String,
    default: ''
  },
  confirmText: {
    type: String,
    default: ''
  },
  confirmDisabled: {
    type: Boolean,
    default: false
  },
  cancelDisabled: {
    type: Boolean,
    default: false
  }
})

const resolvedCancelText = computed(() => props.cancelText || t('modal.cancel'))
const resolvedConfirmText = computed(
  () => props.confirmText || t('modal.confirm')
)

const emit = defineEmits(['close', 'confirm'])
const dialogRef = ref(null)
const titleId = `dialog-title-${Math.random().toString(36).slice(2, 9)}`
let previousFocus = null
let previousBodyOverflow = ''

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

const close = () => {
  if (props.cancelDisabled) return
  emit('close')
}

const handleBackdrop = () => {
  if (props.closeOnBackdrop) close()
}

const handleKeydown = (event) => {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }

  if (event.key !== 'Tab') return
  const focusable = [
    ...(dialogRef.value?.querySelectorAll(focusableSelector) || [])
  ]
  if (focusable.length === 0) {
    event.preventDefault()
    dialogRef.value?.focus()
    return
  }

  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement
  if (!focusable.includes(active)) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
    return
  }
  if (event.shiftKey && active === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

const restorePage = () => {
  document.body.style.overflow = previousBodyOverflow
  if (previousFocus instanceof HTMLElement) previousFocus.focus()
  previousFocus = null
}

watch(
  () => props.isVisible,
  async (visible) => {
    if (visible) {
      previousFocus = document.activeElement
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await nextTick()
      const firstFocusable = dialogRef.value?.querySelector(focusableSelector)
      ;(firstFocusable || dialogRef.value)?.focus()
    } else {
      restorePage()
    }
  }
)

onBeforeUnmount(() => {
  if (props.isVisible) restorePage()
})
</script>

<template>
  <Transition name="dialog-fade">
    <div v-if="isVisible" class="modal-layer">
      <div
        class="modal-backdrop"
        aria-hidden="true"
        @click="handleBackdrop"
      ></div>
      <section
        ref="dialogRef"
        class="modal-card"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
        @keydown="handleKeydown"
      >
        <h2 :id="titleId" class="modal-title">
          <slot name="title">{{ t('modal.defaultTitle') }}</slot>
        </h2>
        <div class="modal-content">
          <slot name="content"></slot>
        </div>
        <div class="modal-actions">
          <button
            type="button"
            class="modal-button modal-button--secondary"
            :disabled="cancelDisabled"
            @click="close"
          >
            {{ resolvedCancelText }}
          </button>
          <button
            type="button"
            class="modal-button modal-button--danger"
            :disabled="confirmDisabled"
            :aria-busy="confirmDisabled ? 'true' : undefined"
            @click="emit('confirm')"
          >
            {{ resolvedConfirmText }}
          </button>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.modal-layer {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
}

.modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(15, 38, 43, 0.5);
  backdrop-filter: blur(6px);
}

.modal-card {
  position: relative;
  z-index: 1;
  width: min(100%, 480px);
  max-height: min(82vh, 740px);
  overflow-y: auto;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: clamp(24px, 4vw, 32px);
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

.modal-card:focus {
  outline: none;
}

.modal-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.25;
}

.modal-content {
  margin: var(--space-4) 0 var(--space-6);
  color: var(--color-ink-muted);
  line-height: 1.7;
}

.modal-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.modal-button {
  min-width: 92px;
  min-height: 44px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  padding: 0 20px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.modal-button:active:not(:disabled) {
  transform: scale(0.985);
}

.modal-button:disabled {
  cursor: wait;
  opacity: 0.6;
}

.modal-button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}

.modal-button--secondary {
  border-color: var(--color-line-strong);
  color: var(--color-ink-soft);
  background: var(--color-surface);
}

.modal-button--secondary:hover:not(:disabled) {
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
  background: var(--color-paper-tint);
}

.modal-button--danger {
  border-color: var(--color-cinnabar);
  color: #fffdf8;
  background: var(--color-cinnabar);
  box-shadow: 0 4px 14px rgba(179, 66, 52, 0.18);
}

.modal-button--danger:hover:not(:disabled) {
  border-color: var(--color-cinnabar-hover);
  background: var(--color-cinnabar-hover);
}

.dialog-fade-enter-active,
.dialog-fade-leave-active {
  transition: opacity var(--transition-base);
}

.dialog-fade-enter-active .modal-card,
.dialog-fade-leave-active .modal-card {
  transition:
    transform var(--transition-base),
    opacity var(--transition-base);
}

.dialog-fade-enter-from,
.dialog-fade-leave-to,
.dialog-fade-enter-from .modal-card,
.dialog-fade-leave-to .modal-card {
  opacity: 0;
}

.dialog-fade-enter-from .modal-card,
.dialog-fade-leave-to .modal-card {
  transform: translateY(-10px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .dialog-fade-enter-active,
  .dialog-fade-leave-active,
  .dialog-fade-enter-active .modal-card,
  .dialog-fade-leave-active .modal-card {
    transition: none;
  }
}
</style>
