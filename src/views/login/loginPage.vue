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
  background: var(--color-paper);
}
.auth-header,
.auth-main,
.auth-footer {
  position: relative;
  z-index: 1;
}

.auth-header {
  display: flex;
  min-height: 78px;
  align-items: center;
  justify-content: space-between;
  gap: 22px;
  border-bottom: 1px solid rgba(23, 58, 64, 0.12);
  padding: 13px clamp(20px, 5vw, 76px);
  background: rgba(255, 253, 247, 0.76);
  backdrop-filter: blur(16px);
}

.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  color: inherit;
  text-decoration: none;
}

.brand-link:focus-visible,
.mode-nav button:focus-visible,
.mode-switch button:focus-visible,
.auth-footer a:focus-visible,
.form-helper a:focus-visible {
  outline: 3px solid #1769d2;
  outline-offset: 3px;
  border-radius: 6px;
}

.header-actions,
.mode-nav {
  display: flex;
  align-items: center;
  gap: 9px;
}

.mode-nav {
  border: 1px solid rgba(23, 58, 64, 0.13);
  border-radius: 999px;
  padding: 3px;
  background: #f5f1e8;
}

.mode-nav button {
  min-width: 72px;
  min-height: 44px;
  border: 0;
  border-radius: 999px;
  color: #52696d;
  background: transparent;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}

.mode-nav button.active {
  color: #fffdf7;
  background: #173a40;
}

.auth-main {
  display: grid;
  width: min(1280px, 100%);
  align-items: center;
  justify-self: center;
  grid-template-columns: minmax(0, 0.92fr) minmax(420px, 0.78fr);
  gap: clamp(24px, 4vw, 60px);
  padding: clamp(42px, 7vh, 88px) clamp(20px, 5vw, 76px);
}

.auth-story {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(1.6rem, 4vw, 4rem);
  background: #173d39;
  color: #fffaf0;
  border-radius: 4px;
}
.salutation {
  align-self: start;
  padding: 0.75rem 1rem;
  border: 1px solid #b1c4b6;
  font: 2.65rem/1.2 var(--font-display);
  margin: 0 0 2rem;
}
.salutation rt {
  font: 0.75rem var(--font-body);
  letter-spacing: 0.12em;
}
.auth-story h1 {
  margin: 0;
  font: 500 clamp(2.2rem, 4.8vw, 4.6rem)/1.05 var(--font-display);
  letter-spacing: -0.035em;
}
.story-lead {
  margin-top: 1.4rem;
  color: #dae5dc;
  line-height: 1.7;
}
.guest-link {
  display: inline-flex;
  align-items: center;
  align-self: start;
  gap: 0.8rem;
  min-height: 44px;
  margin-top: 1.5rem;
  text-decoration: underline;
  text-underline-offset: 0.3rem;
}
.guest-link:focus-visible {
  outline: 3px solid var(--color-focus-dark, #8cc4ff);
  outline-offset: 3px;
  border-radius: 6px;
}
.card-heading > p {
  margin: 0 0 0.55rem;
  color: #913b30;
  font-weight: 700;
}
.auth-card,
.register-panel {
  width: 100%;
  min-width: 0;
  border: 1px solid rgba(23, 58, 64, 0.14);
  border-radius: 4px;
  padding: clamp(26px, 4vw, 42px);
  background: rgba(255, 253, 247, 0.93);
  box-shadow: 0 7px 28px rgba(16, 42, 47, 0.06);
}

.card-heading h2 {
  margin: 0;
  font-family: Georgia, 'Noto Serif SC', serif;
  font-size: clamp(1.75rem, 3vw, 2.35rem);
  font-weight: 560;
}

.card-heading > span {
  display: block;
  margin-top: 8px;
  color: var(--color-muted);
  line-height: 1.6;
}

.session-notice {
  margin: 20px 0 0;
  border-left: 3px solid #b88a3b;
  border-radius: 0 10px 10px 0;
  padding: 11px 14px;
  color: #294b50;
  background: rgba(184, 138, 59, 0.1);
  font-size: 0.84rem;
  line-height: 1.6;
}

.login-form {
  margin-top: 28px;
}

.role-fieldset {
  margin: 0 0 22px;
  border: 0;
  padding: 0;
}

.role-fieldset legend {
  margin-bottom: 8px;
  color: #173a40;
  font-size: 0.875rem;
  font-weight: 650;
}

.role-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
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
  min-height: 64px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid #d2d9d6;
  border-radius: 10px;
  padding: 8px;
  color: #52696d;
  background: #fffdf7;
  font-size: 0.83rem;
  transition:
    border-color 160ms ease,
    background-color 160ms ease;
}

.role-option input:checked + .role-surface {
  border-color: #2f746b;
  color: #173a40;
  background: #eef4f0;
  box-shadow: inset 0 0 0 1px #2f746b;
}

.role-option input:focus-visible + .role-surface {
  outline: 3px solid #1769d2;
  outline-offset: 2px;
}

.form-helper {
  display: flex;
  justify-content: flex-end;
  margin-top: -6px;
}

.form-helper a,
.mode-switch button,
.auth-footer a {
  color: #2f746b;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}

.form-helper a,
.mode-switch button,
.auth-footer a {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
}

.submit-error {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-left: 3px solid var(--color-cinnabar, #b64738);
  border-radius: 0 8px 8px 0;
  color: #9f352b;
  background: var(--color-danger-soft, #f8e9e5);
  font-size: 0.84rem;
  line-height: 1.5;
}

.submit-button {
  width: 100%;
  margin-top: 22px;
}

.mode-switch {
  margin: 25px 0 0;
  color: var(--color-muted);
  text-align: center;
  font-size: 0.9rem;
}

.mode-switch button {
  border: 0;
  padding: 5px;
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
  gap: 20px;
  border-top: 1px solid rgba(23, 58, 64, 0.1);
  padding: 18px clamp(20px, 5vw, 76px);
  color: var(--color-muted);
  font-size: 0.78rem;
}

.auth-footer nav {
  display: flex;
  gap: 18px;
}

.auth-panel-enter-active,
.auth-panel-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.auth-panel-enter-from,
.auth-panel-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 960px) {
  .auth-story {
    padding: 1rem 1.25rem;
  }
  .auth-story h1 {
    font-size: 1.55rem;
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
    gap: 0.75rem;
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
    padding: 1.4rem 1rem;
  }
  .role-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .role-surface {
    min-height: 48px;
    padding: 4px;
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
