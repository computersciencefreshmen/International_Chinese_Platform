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

const close = () => emit('close')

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
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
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
  background: rgba(16, 42, 47, 0.52);
  backdrop-filter: blur(3px);
}

.modal-card {
  position: relative;
  z-index: 1;
  width: min(100%, 480px);
  max-height: min(80vh, 720px);
  overflow-y: auto;
  border: 1px solid rgba(184, 138, 59, 0.26);
  border-radius: 16px;
  padding: clamp(22px, 4vw, 32px);
  color: #102a2f;
  background: #fffdf7;
  box-shadow: 0 28px 70px rgba(16, 42, 47, 0.24);
}

.modal-card:focus {
  outline: none;
}

.modal-title {
  margin: 0;
  font-size: 1.25rem;
}

.modal-content {
  margin: 20px 0 26px;
  color: var(--color-ink-muted, #435658);
  line-height: 1.7;
}

.modal-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.modal-button {
  min-width: 88px;
  min-height: 44px;
  border: 1px solid transparent;
  border-radius: 999px;
  padding: 0 18px;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
  transition:
    background-color var(--transition-fast, 160ms ease),
    border-color var(--transition-fast, 160ms ease),
    opacity var(--transition-fast, 160ms ease);
}

.modal-button:disabled {
  cursor: wait;
  opacity: 0.62;
}

.modal-button:focus-visible {
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 3px;
}

.modal-button--secondary {
  border-color: #cbd4d1;
  color: #173a40;
  background: #fffdf7;
}

.modal-button--secondary:hover:not(:disabled) {
  border-color: var(--color-ink, #102a2f);
}

.modal-button--danger {
  color: #fffdf7;
  background: #b64738;
}

.modal-button--danger:hover:not(:disabled) {
  background: #9a382b;
}

.dialog-fade-enter-active,
.dialog-fade-leave-active {
  transition: opacity 180ms ease;
}

.dialog-fade-enter-active .modal-card,
.dialog-fade-leave-active .modal-card {
  transition:
    transform 180ms ease,
    opacity 180ms ease;
}

.dialog-fade-enter-from,
.dialog-fade-leave-to,
.dialog-fade-enter-from .modal-card,
.dialog-fade-leave-to .modal-card {
  opacity: 0;
}

.dialog-fade-enter-from .modal-card,
.dialog-fade-leave-to .modal-card {
  transform: translateY(-12px) scale(0.985);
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
