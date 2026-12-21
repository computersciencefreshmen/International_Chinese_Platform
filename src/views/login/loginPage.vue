<script setup>
import { computed, ref, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import BrandMark from '@/components/public/BrandMark.vue'
import MyButton from '@/components/basic/MyButton.vue'
import InputComponent from '@/components/basic/InputComponent.vue'
import LanguageToggle from '@/components/service/LanguageToggle.vue'
import RegisterComponent from './components/registerComponent.vue'
import { useStudentStore, useUserStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const { t: localT } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      errors: {
        invalidCredentials: '邮箱、密码或所选角色不匹配，请核对后重试。',
        accountDisabled: '当前账户暂时无法登录，请联系平台支持处理。',
        rateLimited: '登录尝试过于频繁，请稍候片刻再试。'
      }
    },
    en: {
      errors: {
        invalidCredentials:
          'Incorrect email, password, or selected role. Please check and try again.',
        accountDisabled:
          'This account is currently restricted. Contact platform support for help.',
        rateLimited:
          'Too many sign-in attempts. Please wait a moment and try again.'
      }
    }
  }
})
const studentStore = useStudentStore()
const userStore = useUserStore()

const activeMode = ref(route.query.mode === 'register' ? 'register' : 'login')
const selectedRole = ref('student')
const isSubmitting = ref(false)
const formData = ref({ email: '', password: '' })
const errors = ref({ email: '', password: '' })
const submitError = ref('')

const sessionNoticeKey = computed(() => {
  const reason = String(route.query.reason || '')
  if (reason === 'expired') return 'auth.session.expired'
  if (reason === 'offline') return 'auth.session.offline'
  if (reason === 'authentication-required') {
    return 'auth.session.authenticationRequired'
  }
  return ''
})

const roleRoutes = {
  student: '/student/home',
  teacher: '/teacher/home',
  administrator: '/administrator/courseDocking'
}

const resetRoutes = {
  student: '/student/center/changePassword',
  teacher: '/teacher/user?tab=security',
  administrator: '/administrator/center/changePasswordAdmin'
}

const roles = [
  { value: 'student', labelKey: 'auth.roles.student' },
  { value: 'teacher', labelKey: 'auth.roles.teacher' },
  { value: 'administrator', labelKey: 'auth.roles.administrator' }
]

const safeRedirect = (value) => {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return null
  }

  try {
    const destination = new URL(value, window.location.origin)
    if (destination.origin !== window.location.origin) return null
    if (destination.pathname === '/login') return null
    return `${destination.pathname}${destination.search}${destination.hash}`
  } catch {
    return null
  }
}

const switchMode = async (mode) => {
  const nextMode = mode === 'register' ? 'register' : 'login'
  activeMode.value = nextMode
  const query = { ...route.query }
  if (nextMode === 'register') query.mode = 'register'
  else delete query.mode
  await router.replace({ path: '/login', query })
}

watch(
  [
    () => formData.value.email,
    () => formData.value.password,
    selectedRole,
    activeMode
  ],
  () => {
    submitError.value = ''
  }
)

watch(
  () => route.query.mode,
  (mode) => {
    activeMode.value = mode === 'register' ? 'register' : 'login'
  }
)

watchEffect(() => {
  if (typeof document === 'undefined') return
  const pageTitle =
    activeMode.value === 'register'
      ? t('auth.register.title')
      : t('auth.loginTitle')
  document.title = `${pageTitle} · ${t('auth.brandEnglish')}`
  document
    .querySelector('meta[property="og:title"]')
    ?.setAttribute('content', document.title)
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', t('auth.heroDescription'))
  document
    .querySelector('meta[property="og:description"]')
    ?.setAttribute('content', t('auth.heroDescription'))
})

const validateLogin = () => {
  errors.value.email = ''
  errors.value.password = ''
  const email = formData.value.email.trim()

  if (!email) errors.value.email = t('auth.errors.emailRequired')
  else if (!/^\S+@\S+\.\S+$/.test(email)) {
    errors.value.email = t('auth.errors.emailInvalid')
  }

  if (!formData.value.password) {
    errors.value.password = t('auth.errors.passwordRequired')
  }

  return !errors.value.email && !errors.value.password
}

const handleLogin = async () => {
  submitError.value = ''
  if (!validateLogin() || isSubmitting.value) return

  isSubmitting.value = true
  try {
    const profile = await userStore.login({
      role: selectedRole.value,
      email: formData.value.email.trim(),
      password: formData.value.password
    })

    if (!profile) throw new Error(t('auth.errors.invalidProfile'))

    if (profile.role === 'student') studentStore.setUserInfo(profile)
    else studentStore.clearUserInfo()

    const requestedPath = safeRedirect(route.query.redirect)
    let destination = roleRoutes[profile.role] || '/'

    if (profile.mustResetPassword) {
      destination = resetRoutes[profile.role] || destination
    } else if (profile.role === 'student' && requestedPath) {
      destination = requestedPath
    } else if (profile.role !== 'student' && requestedPath) {
      ElMessage.info(t('auth.messages.roleRedirected'))
    }

    ElMessage.success(t('auth.messages.loginSuccess'))
    await router.replace(destination)
  } catch (error) {
    const statusCode = Number(error?.response?.status)
    const serverMsg = String(error?.response?.data?.msg || '').trim()
    let message = t('auth.errors.loginFailed')

    if (error?.message === t('auth.errors.invalidProfile')) {
      message = error.message
    } else if (statusCode === 401) {
      message = localT('errors.invalidCredentials')
    } else if (statusCode === 403) {
      message =
        locale.value === 'zh' && serverMsg
          ? serverMsg
          : localT('errors.accountDisabled')
    } else if (statusCode === 429) {
      message = localT('errors.rateLimited')
    } else if (
      statusCode >= 400 &&
      statusCode < 500 &&
      locale.value === 'zh' &&
      serverMsg
    ) {
      message = serverMsg
    }

    submitError.value = message
    if (!error?.messageShown) {
      ElMessage.error(message)
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="auth-shell">
    <header class="auth-header">
      <RouterLink
        to="/"
        class="brand-link"
        :aria-label="t('auth.brandHomeLabel')"
      >
        <BrandMark />
      </RouterLink>

      <div class="header-actions">
        <LanguageToggle />
        <nav class="mode-nav" :aria-label="t('auth.modeNavigation')">
          <button
            type="button"
            :class="{ active: activeMode === 'login' }"
            :aria-pressed="activeMode === 'login'"
            @click="switchMode('login')"
          >
            {{ t('login') }}
          </button>
          <button
            type="button"
            :class="{ active: activeMode === 'register' }"
            :aria-pressed="activeMode === 'register'"
            @click="switchMode('register')"
          >
            {{ t('register') }}
          </button>
        </nav>
      </div>
    </header>

    <main class="auth-main">
      <section class="auth-story" aria-labelledby="auth-story-title">
        <p class="salutation" lang="zh-CN">
          <ruby>你好<rt>nǐ hǎo</rt></ruby>
        </p>
        <h1 id="auth-story-title">{{ t('auth.heroTitle') }}</h1>
        <p class="story-lead">{{ t('auth.heroDescription') }}</p>
        <RouterLink to="/practice" class="guest-link"
          >{{ t('auth.guestPractice') }}
          <span aria-hidden="true">↗</span></RouterLink
        >
      </section>

      <Transition name="auth-panel" mode="out-in">
        <section v-if="activeMode === 'login'" key="login" class="auth-card">
          <div class="card-heading">
            <p>{{ t('auth.loginEyebrow') }}</p>
            <h2>{{ t('auth.loginTitle') }}</h2>
            <span>{{ t('auth.loginDescription') }}</span>
          </div>

          <p v-if="sessionNoticeKey" class="session-notice" role="status">
            {{ t(sessionNoticeKey) }}
          </p>

          <form class="login-form" novalidate @submit.prevent="handleLogin">
            <fieldset class="role-fieldset">
              <legend>{{ t('auth.roleLegend') }}</legend>
              <div class="role-grid">
                <label
                  v-for="role in roles"
                  :key="role.value"
                  class="role-option"
                >
                  <input
                    v-model="selectedRole"
                    type="radio"
                    name="role"
                    :value="role.value"
                  />
                  <span class="role-surface">
                    <span>{{ t(role.labelKey) }}</span>
                  </span>
                </label>
              </div>
            </fieldset>

            <InputComponent
              id="login-email"
              v-model="formData.email"
              type="email"
              name="email"
              autocomplete="username"
              inputmode="email"
              :label="t('auth.fields.email')"
              :placeholder="t('auth.placeholders.email')"
              :error="errors.email"
              required
            />
            <InputComponent
              id="login-password"
              v-model="formData.password"
              type="password"
              name="password"
              autocomplete="current-password"
              :label="t('auth.fields.password')"
              :placeholder="t('auth.placeholders.password')"
              :error="errors.password"
              required
            />

            <div class="form-helper">
              <RouterLink to="/account-recovery">{{
                t('auth.recoveryLink')
              }}</RouterLink>
            </div>

            <p
              v-if="submitError"
              class="submit-error"
              role="alert"
              aria-live="assertive"
            >
              {{ submitError }}
            </p>

            <MyButton
              class="submit-button"
              type="primary"
              size="large"
              native-type="submit"
              :loading="isSubmitting"
              :disabled="isSubmitting"
            >
              {{ t('auth.actions.login') }}
            </MyButton>
          </form>

          <p class="mode-switch">
            {{ t('auth.noAccount') }}
            <button type="button" @click="switchMode('register')">
              {{ t('auth.actions.createAccount') }}
            </button>
          </p>
        </section>

        <RegisterComponent
          v-else
          key="register"
          class="register-panel"
          @switch-to-login="switchMode('login')"
        />
      </Transition>
    </main>

    <footer class="auth-footer">
      <span>{{ t('auth.betaLabel') }}</span>
      <nav :aria-label="t('auth.legalNavigation')">
        <RouterLink to="/legal/terms">{{ t('auth.terms') }}</RouterLink>
        <RouterLink to="/legal/privacy">{{ t('auth.privacy') }}</RouterLink>
      </nav>
    </footer>
  </div>
</template>

<style scoped>
.auth-shell {
  display: grid;
  min-height: 100dvh;
  grid-template-rows: auto 1fr auto;
  color: var(--color-ink);
  background:
    radial-gradient(
      circle at 12% 14%,
      rgba(184, 137, 54, 0.08),
      transparent 30rem
    ),
    radial-gradient(
      circle at 86% 82%,
      rgba(36, 94, 83, 0.07),
      transparent 34rem
    ),
    var(--color-paper);
}

.auth-header,
.auth-main,
.auth-footer {
  position: relative;
  z-index: 1;
}

.auth-header {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  min-height: var(--header-height);
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  border-bottom: 1px solid var(--color-line);
  padding: 0.75rem clamp(1.25rem, 5vw, 4.75rem);
  background: rgba(255, 253, 248, 0.88);
  backdrop-filter: blur(20px) saturate(140%);
  box-shadow: 0 1px 0 rgba(15, 38, 43, 0.04);
}

.brand-link {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 0.75rem;
  color: inherit;
  text-decoration: none;
}

.brand-link:focus-visible,
.mode-nav button:focus-visible,
.mode-switch button:focus-visible,
.auth-footer a:focus-visible,
.form-helper a:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  border-radius: var(--radius-xs);
}

.header-actions,
.mode-nav {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.mode-nav {
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  padding: 0.2rem;
  background: var(--color-paper-tint);
}

.mode-nav button {
  min-width: 4.5rem;
  min-height: 44px;
  padding: 0 0.95rem;
  border: 0;
  border-radius: var(--radius-pill);
  color: var(--color-ink-muted);
  background: transparent;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.mode-nav button:hover:not(.active) {
  color: var(--color-ink);
}

.mode-nav button.active {
  color: var(--color-surface);
  background: var(--color-ink);
  box-shadow: var(--shadow-xs);
}

.auth-main {
  display: grid;
  width: min(var(--content-max), 100%);
  align-items: center;
  justify-self: center;
  grid-template-columns: minmax(0, 0.92fr) minmax(420px, 0.78fr);
  gap: clamp(1.5rem, 4vw, 3.75rem);
  padding: clamp(2.25rem, 6vh, 4.75rem) clamp(1.25rem, 5vw, 4.75rem);
}

.auth-story {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(1.75rem, 4vw, 4rem);
  border: 1px solid rgba(255, 253, 248, 0.12);
  border-radius: var(--radius-lg);
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 86% 14%,
      rgba(179, 66, 52, 0.36),
      transparent 16rem
    ),
    linear-gradient(
      145deg,
      var(--color-ink) 0%,
      var(--color-ink-soft) 58%,
      var(--color-jade-hover) 100%
    );
  box-shadow: var(--shadow-md);
}

.auth-story::after {
  position: absolute;
  inset: 0;
  z-index: -1;
  opacity: 0.14;
  background: repeating-radial-gradient(
    ellipse at 92% 112%,
    transparent 0 19px,
    rgba(255, 253, 248, 0.42) 20px 21px,
    transparent 22px 32px
  );
  mask-image: linear-gradient(to top left, #000 18%, transparent 72%);
  content: '';
  pointer-events: none;
}

.salutation {
  align-self: start;
  padding: 0.8rem 1.15rem;
  border: 1px solid rgba(184, 137, 54, 0.45);
  border-radius: var(--radius-md);
  background: rgba(255, 253, 248, 0.06);
  color: var(--color-surface);
  font-family: var(--font-display);
  font-size: 2.65rem;
  font-weight: 500;
  line-height: 1.2;
  margin: 0 0 2rem;
  backdrop-filter: blur(8px);
}

.salutation rt {
  color: color-mix(in srgb, var(--color-gold) 74%, var(--color-surface));
  font: 600 0.75rem var(--font-body);
  letter-spacing: 0.12em;
}

.auth-story h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 4.6vw, 4.35rem);
  font-weight: 500;
  line-height: 1.06;
  letter-spacing: -0.035em;
}

.story-lead {
  max-width: 34rem;
  margin: 1.35rem 0 0;
  color: rgba(255, 253, 248, 0.86);
  line-height: 1.75;
}

.guest-link {
  display: inline-flex;
  align-items: center;
  align-self: start;
  gap: 0.55rem;
  min-height: 44px;
  margin-top: 1.75rem;
  padding: 0.55rem 1.15rem;
  border: 1px solid rgba(255, 253, 248, 0.28);
  border-radius: var(--radius-pill);
  color: var(--color-surface);
  background: rgba(255, 253, 248, 0.08);
  font-size: 0.88rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.guest-link:hover {
  border-color: rgba(255, 253, 248, 0.55);
  background: rgba(255, 253, 248, 0.16);
  transform: translateY(-1px);
}

.guest-link:active {
  transform: translateY(0) scale(0.985);
}

.guest-link:focus-visible {
  outline: 3px solid var(--color-focus-dark);
  outline-offset: 2px;
}

.card-heading > p {
  margin: 0 0 0.5rem;
  color: var(--color-cinnabar);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.auth-card,
.register-panel {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: clamp(1.65rem, 4vw, 2.65rem);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.card-heading h2 {
  margin: 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3vw, 2.35rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: 1.18;
}

.card-heading > span {
  display: block;
  margin-top: 0.5rem;
  color: var(--color-ink-muted);
  line-height: 1.6;
}

.session-notice {
  margin: 1.25rem 0 0;
  border: 1px solid rgba(184, 137, 54, 0.34);
  border-left: 3px solid var(--color-gold);
  border-radius: var(--radius-sm);
  padding: 0.7rem 0.9rem;
  color: var(--color-gold-ink);
  background: var(--color-gold-soft);
  font-size: 0.84rem;
  line-height: 1.6;
}

.login-form {
  margin-top: 1.75rem;
}

.role-fieldset {
  margin: 0 0 1.35rem;
  border: 0;
  padding: 0;
}

.role-fieldset legend {
  margin-bottom: 0.5rem;
  color: var(--color-ink);
  font-size: 0.875rem;
  font-weight: 600;
}

.role-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.role-option {
  cursor: pointer;
}

.role-option input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.role-surface {
  display: flex;
  min-height: 4rem;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  padding: 0.5rem;
  color: var(--color-ink-muted);
  background: var(--color-surface);
  font-size: 0.84rem;
  font-weight: 600;
  text-align: center;
  box-shadow: var(--shadow-xs);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.role-option:hover .role-surface {
  border-color: var(--color-jade);
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

.role-option input:checked + .role-surface {
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
  box-shadow: inset 0 0 0 1px var(--color-jade);
}

.role-option input:focus-visible + .role-surface {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.form-helper {
  display: flex;
  justify-content: flex-end;
  margin-top: -0.35rem;
}

.form-helper a,
.mode-switch button,
.auth-footer a {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  color: var(--color-jade);
  font-weight: 600;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  transition: color var(--transition-fast);
}

.register-panel :deep(.login-switch button) {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  padding-inline: 12px;
}

.form-helper a:hover,
.mode-switch button:hover,
.auth-footer a:hover {
  color: var(--color-jade-hover);
}

.submit-error {
  margin: 0.75rem 0 0;
  padding: 0.65rem 0.85rem;
  border: 1px solid rgba(179, 66, 52, 0.28);
  border-left: 3px solid var(--color-cinnabar);
  border-radius: var(--radius-sm);
  color: var(--color-cinnabar-hover);
  background: var(--color-danger-soft);
  font-size: 0.84rem;
  line-height: 1.5;
}

.submit-button {
  width: 100%;
  margin-top: 1.35rem;
}

.mode-switch {
  margin: 1.5rem 0 0;
  color: var(--color-ink-muted);
  text-align: center;
  font-size: 0.9rem;
}

.mode-switch button {
  min-width: 44px;
  min-height: 44px;
  justify-content: center;
  border: 0;
  padding: 0.3rem 12px;
  background: transparent;
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}

.auth-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  border-top: 1px solid var(--color-line);
  padding: 1rem clamp(1.25rem, 5vw, 4.75rem);
  color: var(--color-ink-muted);
  font-size: 0.78rem;
  background: rgba(255, 253, 248, 0.65);
}

.auth-footer nav {
  display: flex;
  gap: 1.1rem;
}

.auth-panel-enter-active,
.auth-panel-leave-active {
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.auth-panel-enter-from,
.auth-panel-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 960px) {
  .auth-story {
    padding: 1.15rem 1.35rem;
  }
  .auth-story h1 {
    font-size: 1.65rem;
  }
  .salutation,
  .story-lead,
  .guest-link {
    display: none;
  }
  .auth-main {
    grid-template-columns: minmax(0, 1fr);
    width: min(44rem, 100%);
    align-content: start;
    gap: 1rem;
  }
}

@media (max-width: 640px) {
  .auth-header {
    flex-wrap: wrap;
    gap: 0.5rem;
    padding: 0.8rem 1rem;
  }
  .header-actions {
    flex-wrap: wrap;
  }
  .auth-main {
    padding: 1rem;
  }
  .auth-card,
  .register-panel {
    padding: 1.35rem 1.05rem;
  }
  .role-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .role-surface {
    min-height: 48px;
    padding: 0.35rem;
    font-size: 0.78rem;
  }
  .auth-footer {
    flex-wrap: wrap;
    gap: 0.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-panel-enter-active,
  .auth-panel-leave-active {
    transition: none;
  }
}
</style>
