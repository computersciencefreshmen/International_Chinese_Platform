<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = defineProps({
  type: {
    type: String,
    default: 'text'
  },
  placeholder: {
    type: String,
    default: ''
  },
  modelValue: {
    type: [String, Number],
    default: ''
  },
  label: {
    type: String,
    default: ''
  },
  error: {
    type: String,
    default: ''
  },
  roundedLg: {
    type: Boolean,
    default: false
  },
  innerLabel: {
    type: Boolean,
    default: true
  },
  id: {
    type: String,
    required: true
  },
  name: {
    type: String,
    default: ''
  },
  autocomplete: {
    type: String,
    default: ''
  },
  inputmode: {
    type: String,
    default: ''
  },
  min: {
    type: [String, Number],
    default: undefined
  },
  max: {
    type: [String, Number],
    default: undefined
  },
  maxlength: {
    type: [String, Number],
    default: undefined
  },
  required: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  },
  emailOptions: {
    type: Array,
    default: () => [
      { value: '@qq.com', label: 'QQ 邮箱' },
      { value: '@gmail.com', label: 'Gmail' },
      { value: '@outlook.com', label: 'Outlook' }
    ]
  },
  showEmailTypeSelector: {
    type: Boolean,
    default: false
  },
  emailTypeLabel: {
    type: String,
    default: ''
  },
  showCountdown: {
    type: Boolean,
    default: false
  },
  countdownTime: {
    type: Number,
    default: 60
  },
  isSendCode: {
    type: Boolean,
    default: false
  },
  requestCode: {
    type: Function,
    default: null
  },
  codeButtonLabel: {
    type: String,
    default: ''
  },
  codeBusyLabel: {
    type: String,
    default: ''
  },
  countdownLabel: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:emailType',
  'verificationCode',
  'codeStarted'
])

const emailType = ref('')
const passwordVisible = ref(false)
const countdown = ref(props.countdownTime)
const isCounting = ref(false)
const codeBusy = ref(false)
let countdownTimer = null

const errorId = computed(() => `${props.id}-error`)
const resolvedEmailTypeLabel = computed(
  () => props.emailTypeLabel || t('input.emailDomain')
)
const resolvedCodeButtonLabel = computed(
  () => props.codeButtonLabel || t('input.sendCode')
)
const resolvedCodeBusyLabel = computed(
  () => props.codeBusyLabel || t('input.sendingCode')
)
const countdownText = computed(() =>
  (props.countdownLabel || t('input.countdown')).replace(
    '{seconds}',
    String(countdown.value)
  )
)

const clearCountdown = () => {
  if (countdownTimer) window.clearInterval(countdownTimer)
  countdownTimer = null
}

const beginCountdown = () => {
  clearCountdown()
  isCounting.value = true
  countdown.value = props.countdownTime
  countdownTimer = window.setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      clearCountdown()
      isCounting.value = false
      countdown.value = props.countdownTime
    }
  }, 1000)
}

const startCountdown = async () => {
  if (isCounting.value || codeBusy.value || props.disabled) return

  emit('verificationCode')
  await nextTick()

  if (props.requestCode) {
    codeBusy.value = true
    try {
      const sent = await props.requestCode()
      if (sent !== false) beginCountdown()
    } finally {
      codeBusy.value = false
    }
    return
  }

  if (!props.isSendCode) return
  emit('codeStarted')
  beginCountdown()
}

onBeforeUnmount(clearCountdown)
</script>

<template>
  <div
    class="field"
    :class="{
      'field--error': error,
      'field--horizontal': !innerLabel,
      'field--rounded': roundedLg
    }"
  >
    <label :for="id" class="field__label">
      {{ label }}<span v-if="required" aria-hidden="true"> *</span>
    </label>

    <div class="field__control">
      <input
        :id="id"
        :name="name || id"
        :type="type === 'password' && passwordVisible ? 'text' : type"
        :placeholder="placeholder"
        :value="modelValue"
        :autocomplete="autocomplete || undefined"
        :inputmode="inputmode || undefined"
        :min="min"
        :max="max"
        :maxlength="maxlength"
        :required="required"
        :disabled="disabled"
        :aria-invalid="error ? 'true' : 'false'"
        :aria-describedby="error ? errorId : undefined"
        :class="{
          'field__input--with-selector': showEmailTypeSelector,
          'field__input--with-action': showCountdown,
          'field__input--password': type === 'password'
        }"
        class="field__input"
        @input="emit('update:modelValue', $event.target.value)"
      />

      <div v-if="type === 'password'" class="field__action">
        <button
          type="button"
          :aria-controls="id"
          :disabled="disabled"
          :aria-label="
            $t(passwordVisible ? 'auth.hidePassword' : 'auth.showPassword')
          "
          @click="passwordVisible = !passwordVisible"
        >
          {{ $t(passwordVisible ? 'auth.hide' : 'auth.show') }}
        </button>
      </div>
      <label v-if="showEmailTypeSelector" class="field__selector">
        <span class="sr-only">{{ resolvedEmailTypeLabel }}</span>
        <select
          v-model="emailType"
          :aria-label="resolvedEmailTypeLabel"
          @change="emit('update:emailType', emailType)"
        >
          <option disabled value="">@</option>
          <option
            v-for="option in emailOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.value }}
          </option>
        </select>
      </label>

      <div v-if="showCountdown" class="field__action">
        <button
          v-if="!isCounting"
          type="button"
          :disabled="codeBusy || disabled"
          :aria-busy="codeBusy ? 'true' : undefined"
          @click="startCountdown"
        >
          {{ codeBusy ? resolvedCodeBusyLabel : resolvedCodeButtonLabel }}
        </button>
        <span v-else class="tabular-nums" role="status" aria-live="polite">
          {{ countdownText }}
        </span>
      </div>
    </div>

    <p v-if="error" :id="errorId" class="field__error" role="alert">
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  gap: 7px;
  width: 100%;
  margin-bottom: 18px;
}

.field__label {
  color: var(--color-ink-soft);
  font-size: 0.875rem;
  font-weight: 600;
}

.field__label span {
  color: var(--color-cinnabar);
}

.field__control {
  position: relative;
}

.field__input {
  width: 100%;
  min-height: 48px;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  padding: 11px 14px;
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  font: inherit;
  line-height: 1.45;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    background-color var(--transition-fast);
}

.field__input::placeholder {
  color: var(--color-ink-subtle);
}

.field__input:hover:not(:disabled) {
  border-color: rgba(36, 94, 83, 0.45);
}

.field__input:focus {
  border-color: var(--color-jade);
  background: var(--color-surface-elevated);
  box-shadow: var(--shadow-focus);
}

.field__input:focus-visible,
.field__selector select:focus-visible,
.field__action button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.field__input:disabled {
  cursor: not-allowed;
  background: var(--color-paper-warm);
}

.field__input--with-selector {
  padding-right: min(42%, 190px);
}

.field__input--with-action {
  padding-right: 132px;
}

.field__input--password {
  padding-right: 5.5rem;
}

.field__input--password + .field__action button {
  min-width: 3.3rem;
}

.field__selector,
.field__action {
  position: absolute;
  top: 3px;
  right: 3px;
  bottom: 3px;
  display: flex;
  align-items: center;
  border-left: 1px solid var(--color-line);
  padding-left: 8px;
}

.field__selector select,
.field__action button {
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: var(--radius-xs);
  padding: 0 10px;
  color: var(--color-jade);
  background: transparent;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.field__action button {
  cursor: pointer;
}

.field__action button:hover:not(:disabled) {
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
}

.field__action button:active:not(:disabled) {
  transform: scale(0.985);
}

.field__action button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.field__action span {
  min-width: 112px;
  color: var(--color-ink-muted);
  text-align: center;
  font-size: 0.75rem;
  font-weight: 600;
}

.field__error {
  margin: 0;
  color: var(--color-cinnabar-hover);
  font-size: 0.8125rem;
  font-weight: 500;
}

.field--error .field__input {
  border-color: var(--color-cinnabar);
  box-shadow: 0 0 0 2px rgba(179, 66, 52, 0.14);
}

.field--rounded .field__input {
  border-radius: var(--radius-md);
}

.field--horizontal {
  grid-template-columns: minmax(90px, auto) 1fr;
  align-items: center;
}

.field--horizontal .field__error {
  grid-column: 2;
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

@media (max-width: 480px) {
  .field__input--with-action {
    padding-right: 118px;
  }

  .field__action button,
  .field__action span {
    min-width: 98px;
    padding-inline: 5px;
  }

  .field--horizontal {
    grid-template-columns: 1fr;
  }

  .field--horizontal .field__error {
    grid-column: 1;
  }
}
</style>
