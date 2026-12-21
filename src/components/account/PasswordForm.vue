<script setup>
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useI18n } from 'vue-i18n'
import { updatePassword } from '@/api/platform'
import { useUserStore } from '@/stores'

const userStore = useUserStore()
const { t } = useI18n()
const { t: localT } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      badge: 'SECURITY · 02',
      strengthLabel: '密码强度',
      strength: {
        empty: '待输入',
        weak: '较弱',
        fair: '中等',
        strong: '较强'
      },
      match: {
        matching: '两次输入的新密码一致',
        mismatch: '两次输入的新密码不一致'
      },
      met: '已满足：'
    },
    en: {
      badge: 'SECURITY · 02',
      strengthLabel: 'Password strength',
      strength: {
        empty: 'Not entered',
        weak: 'Weak',
        fair: 'Fair',
        strong: 'Strong'
      },
      match: {
        matching: 'New passwords match',
        mismatch: 'New passwords do not match'
      },
      met: 'Met: '
    }
  }
})
const saving = ref(false)
const errorMessage = ref('')
const statusMessage = ref('')
const form = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const hasMinLength = computed(() => form.newPassword.length >= 8)
const hasLetter = computed(() => /[A-Za-z]/.test(form.newPassword))
const hasMixedCase = computed(
  () => /[a-z]/.test(form.newPassword) && /[A-Z]/.test(form.newPassword)
)
const hasNumber = computed(() => /\d/.test(form.newPassword))

const strengthLevel = computed(() => {
  if (!form.newPassword) return 'empty'
  const score = [
    hasMinLength.value,
    hasLetter.value,
    hasNumber.value,
    hasMixedCase.value || form.newPassword.length >= 12
  ].filter(Boolean).length
  if (score >= 4) return 'strong'
  if (score >= 3) return 'fair'
  return 'weak'
})

const matchState = computed(() => {
  if (!form.confirmPassword) return 'idle'
  return form.newPassword === form.confirmPassword ? 'matching' : 'mismatch'
})

const liveFeedback = computed(() => {
  if (statusMessage.value) return statusMessage.value
  if (matchState.value === 'matching') return localT('match.matching')
  if (matchState.value === 'mismatch') return localT('match.mismatch')
  return ''
})

async function submit() {
  errorMessage.value = ''
  statusMessage.value = ''
  if (form.newPassword !== form.confirmPassword) {
    errorMessage.value = t('account.password.errors.mismatch')
    return
  }
  if (
    form.newPassword.length < 8 ||
    !/[A-Za-z]/.test(form.newPassword) ||
    !/\d/.test(form.newPassword)
  ) {
    errorMessage.value = t('account.password.errors.strength')
    return
  }

  saving.value = true
  try {
    const profile = await updatePassword(form)
    userStore.setSession(profile)
    form.currentPassword = ''
    form.newPassword = ''
    form.confirmPassword = ''
    statusMessage.value = t('account.password.success')
    ElMessage.success(statusMessage.value)
  } catch {
    errorMessage.value = t('account.password.errors.failed')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="password-page" aria-labelledby="password-title">
    <div class="security-card">
      <div class="security-index">{{ localT('badge') }}</div>
      <header class="security-header">
        <p class="eyebrow">{{ t('account.password.eyebrow') }}</p>
        <h1 id="password-title">{{ t('account.password.title') }}</h1>
        <p class="lead">{{ t('account.password.description') }}</p>
      </header>
      <el-alert
        v-if="userStore.profile?.mustResetPassword"
        class="mandatory-reset"
        :title="t('account.password.mustResetTitle')"
        :description="t('account.password.mustResetDescription')"
        type="warning"
        show-icon
        :closable="false"
      />
      <el-form label-position="top" @submit.prevent="submit">
        <el-form-item :label="t('account.password.current')">
          <el-input
            v-model="form.currentPassword"
            type="password"
            autocomplete="current-password"
            show-password
          />
        </el-form-item>
        <el-form-item :label="t('account.password.new')">
          <el-input
            v-model="form.newPassword"
            type="password"
            autocomplete="new-password"
            show-password
          />
        </el-form-item>
        <div
          class="strength-meter"
          :data-strength="strengthLevel"
          aria-live="polite"
        >
          <span class="strength-label">
            {{ localT('strengthLabel') }}：
            <strong>{{ localT(`strength.${strengthLevel}`) }}</strong>
          </span>
          <div class="strength-track" aria-hidden="true">
            <span class="strength-fill"></span>
          </div>
        </div>
        <el-form-item :label="t('account.password.confirm')">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            autocomplete="new-password"
            show-password
            @keyup.enter="submit"
          />
        </el-form-item>
        <div class="password-rule">
          <span :class="{ 'is-met': hasMinLength }">
            <template v-if="hasMinLength">{{ localT('met') }}</template>
            {{ t('account.password.rules.length') }}
          </span>
          <span :class="{ 'is-met': hasMixedCase || hasLetter }">
            <template v-if="hasMixedCase || hasLetter">{{
              localT('met')
            }}</template>
            {{ t('account.password.rules.letter') }}
          </span>
          <span :class="{ 'is-met': hasNumber }">
            <template v-if="hasNumber">{{ localT('met') }}</template>
            {{ t('account.password.rules.number') }}
          </span>
        </div>
        <p
          v-if="liveFeedback"
          class="live-feedback"
          :class="{
            'is-match': matchState === 'matching' || Boolean(statusMessage),
            'is-mismatch': matchState === 'mismatch' && !statusMessage
          }"
          aria-live="polite"
          aria-atomic="true"
        >
          {{ liveFeedback }}
        </p>
        <el-alert
          v-if="errorMessage"
          class="password-error"
          role="alert"
          :title="errorMessage"
          type="error"
          show-icon
          :closable="false"
        />
        <el-button type="primary" native-type="submit" :loading="saving">
          {{ t('account.password.submit') }}
        </el-button>
      </el-form>
    </div>
  </section>
</template>

<style scoped>
.password-page {
  min-height: 100%;
  padding: clamp(24px, 5vw, 56px) clamp(16px, 4vw, 48px);
  color: var(--color-ink);
  background:
    radial-gradient(
      circle at 88% 12%,
      color-mix(in srgb, var(--color-jade) 7%, transparent),
      transparent 30%
    ),
    var(--color-paper);
  font-family: var(--font-body);
}

.security-card {
  position: relative;
  max-width: 660px;
  margin: 0 auto;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: clamp(24px, 5vw, 44px);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.security-index {
  display: inline-flex;
  align-items: center;
  margin-bottom: 14px;
  border: 1px solid rgba(179, 66, 52, 0.25);
  border-radius: var(--radius-pill);
  padding: 4px 12px;
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.security-header {
  margin-bottom: 26px;
  border-bottom: 1px solid var(--color-line);
  padding-bottom: 20px;
}

.security-header .eyebrow {
  margin: 0;
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.security-header h1 {
  margin: 8px 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 4vw, 2.4rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.025em;
}

.security-header .lead {
  margin: 0;
  color: var(--color-ink-muted);
  line-height: 1.7;
}

.mandatory-reset {
  margin-bottom: 22px;
}

.strength-meter {
  display: grid;
  gap: 8px;
  margin: -4px 0 18px;
  padding: 12px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-paper-tint);
}

.strength-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--color-ink-muted);
  font-size: 0.8rem;
  font-weight: 500;
}

.strength-label strong {
  color: var(--color-ink);
  font-weight: 700;
}

.strength-track {
  height: 7px;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: rgba(15, 38, 43, 0.1);
}

.strength-fill {
  display: block;
  width: 0%;
  height: 100%;
  border-radius: inherit;
  background: var(--color-ink-muted);
  transition:
    width var(--transition-base),
    background var(--transition-base);
}

.strength-meter[data-strength='weak'] .strength-fill {
  width: 34%;
  background: var(--color-cinnabar);
}

.strength-meter[data-strength='fair'] .strength-fill {
  width: 68%;
  background: var(--color-gold);
}

.strength-meter[data-strength='strong'] .strength-fill {
  width: 100%;
  background: var(--color-jade);
}

.password-rule {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 4px 0 18px;
}

.password-rule span {
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  padding: 5px 12px;
  color: var(--color-ink-muted);
  background: var(--color-paper-tint);
  font-size: 0.75rem;
  font-weight: 500;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.password-rule span.is-met {
  border-color: var(--color-line-jade);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
  font-weight: 600;
}

.live-feedback {
  margin: 0 0 14px;
  font-size: 0.85rem;
  font-weight: 600;
}

.live-feedback.is-match {
  color: var(--color-jade-hover);
}

.live-feedback.is-mismatch {
  color: var(--color-cinnabar);
}

.password-error {
  margin-bottom: 14px;
}

:deep(.el-button--primary) {
  width: 100%;
  min-height: 46px;
  margin-top: 10px;
  border-color: var(--color-jade);
  border-radius: var(--radius-sm);
  background: var(--color-jade);
  font-weight: 600;
  letter-spacing: 0.04em;
}

:deep(.el-button--primary:hover:not(:disabled)),
:deep(.el-button--primary:focus-visible:not(:disabled)) {
  border-color: var(--color-jade-hover);
  background: var(--color-jade-hover);
}

@media (max-width: 560px) {
  .password-page {
    padding: 16px 12px;
  }

  .security-card {
    padding: 20px 16px;
    border-radius: var(--radius-md);
  }
}
</style>
