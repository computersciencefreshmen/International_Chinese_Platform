<script setup>
import { computed, ref, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import MyButton from '@/components/basic/MyButton.vue'
import InputComponent from '@/components/basic/InputComponent.vue'
import LanguageToggle from '@/components/service/LanguageToggle.vue'
import RegisterComponent from './components/registerComponent.vue'
import { useStudentStore, useUserStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const studentStore = useStudentStore()
const userStore = useUserStore()

const activeMode = ref(route.query.mode === 'register' ? 'register' : 'login')
const selectedRole = ref('student')
const isSubmitting = ref(false)
const formData = ref({ email: '', password: '' })
const errors = ref({ email: '', password: '' })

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
  { value: 'student', labelKey: 'auth.roles.student', mark: '01' },
  { value: 'teacher', labelKey: 'auth.roles.teacher', mark: '02' },
  { value: 'administrator', labelKey: 'auth.roles.administrator', mark: '03' }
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
    if (!error.messageShown) {
      ElMessage.error(
        error.message === t('auth.errors.invalidProfile')
          ? error.message
          : t('auth.errors.loginFailed')
      )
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
        <span class="brand-seal" aria-hidden="true">华</span>
        <span>
          <strong>{{ t('auth.brandShort') }}</strong>
          <small>{{ t('auth.brandEnglish') }}</small>
        </span>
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
        <p class="eyebrow">{{ t('auth.eyebrow') }}</p>
        <h1 id="auth-story-title">{{ t('auth.heroTitle') }}</h1>
        <p class="story-lead">{{ t('auth.heroDescription') }}</p>
        <ul class="trust-list">
          <li>
            <span aria-hidden="true">01</span>{{ t('auth.trust.verified') }}
          </li>
          <li>
            <span aria-hidden="true">02</span>{{ t('auth.trust.firstParty') }}
          </li>
          <li>
            <span aria-hidden="true">03</span>{{ t('auth.trust.realLearning') }}
          </li>
        </ul>
        <blockquote>
          <p>{{ t('auth.quote') }}</p>
          <cite>{{ t('auth.quoteCaption') }}</cite>
        </blockquote>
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
                    <b aria-hidden="true">{{ role.mark }}</b>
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
  position: relative;
  display: grid;
  min-height: 100vh;
  grid-template-rows: auto 1fr auto;
  overflow: hidden;
  color: #102a2f;
  background:
    radial-gradient(
      circle at 8% 14%,
      rgba(184, 138, 59, 0.13),
      transparent 27%
    ),
    linear-gradient(
      125deg,
      rgba(255, 253, 247, 0.8),
      rgba(245, 241, 232, 0.96)
    ),
    repeating-linear-gradient(
      90deg,
      transparent 0 47px,
      rgba(23, 58, 64, 0.025) 47px 48px
    ),
    #f5f1e8;
}

.auth-shell::after {
  position: fixed;
  z-index: 0;
  top: 82px;
  right: clamp(-150px, -7vw, -20px);
  width: clamp(260px, 35vw, 520px);
  border: 1px solid rgba(47, 116, 107, 0.13);
  content: '';
  aspect-ratio: 1;
  transform: rotate(45deg);
  pointer-events: none;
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

.brand-seal {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 10px 10px 10px 2px;
  color: #fffdf7;
  background: #b64738;
  font-family: Georgia, 'Noto Serif SC', serif;
  font-size: 1.15rem;
  box-shadow: 0 8px 18px rgba(182, 71, 56, 0.2);
}

.brand-link > span:last-child {
  display: grid;
}

.brand-link strong {
  font-family: Georgia, 'Noto Serif SC', 'Songti SC', serif;
  letter-spacing: 0.08em;
}

.brand-link small {
  color: #62757a;
  font-size: 0.58rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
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
  gap: clamp(40px, 8vw, 112px);
  padding: clamp(42px, 7vh, 88px) clamp(20px, 5vw, 76px);
}

.auth-story {
  max-width: 610px;
}

.eyebrow,
.card-heading > p {
  margin: 0 0 12px;
  color: #b64738;
  font-size: 0.72rem;
  font-weight: 750;
  letter-spacing: 0.17em;
  text-transform: uppercase;
}

.auth-story h1 {
  max-width: 620px;
  margin: 0;
  font-family: Georgia, 'Noto Serif SC', 'Songti SC', serif;
  font-size: clamp(2.55rem, 5.4vw, 5rem);
  font-weight: 540;
  letter-spacing: -0.035em;
  line-height: 1.05;
}

.story-lead {
  max-width: 540px;
  margin: 26px 0 0;
  color: #52696d;
  font-size: clamp(1rem, 1.4vw, 1.16rem);
  line-height: 1.8;
}

.trust-list {
  display: grid;
  gap: 10px;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
}

.trust-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #294b50;
}

.trust-list span {
  color: #b88a3b;
  font-family: ui-monospace, monospace;
  font-size: 0.68rem;
  letter-spacing: 0.08em;
}

blockquote {
  margin: 34px 0 0;
  border-left: 2px solid #b64738;
  padding-left: 18px;
  color: #173a40;
  font-family: Georgia, 'Noto Serif SC', serif;
}

blockquote p {
  margin: 0;
  font-size: 1.08rem;
}

blockquote cite {
  display: block;
  margin-top: 6px;
  color: #62757a;
  font-family: inherit;
  font-size: 0.76rem;
  font-style: normal;
}

.auth-card,
.register-panel {
  width: 100%;
  border: 1px solid rgba(23, 58, 64, 0.14);
  border-radius: 24px;
  padding: clamp(26px, 4vw, 42px);
  background: rgba(255, 253, 247, 0.93);
  box-shadow: 0 28px 78px rgba(16, 42, 47, 0.13);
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
  color: #62757a;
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

.role-surface b {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 8px;
  color: #2f746b;
  background: #e7efeb;
  font-family: Georgia, 'Noto Serif SC', serif;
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

.submit-button {
  width: 100%;
  margin-top: 22px;
}

.mode-switch {
  margin: 25px 0 0;
  color: #62757a;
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
  color: #62757a;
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
  .auth-main {
    grid-template-columns: 1fr;
    gap: 42px;
  }

  .auth-story {
    max-width: 720px;
  }

  .auth-story h1 {
    font-size: clamp(2.55rem, 9vw, 4.8rem);
  }
}

@media (max-width: 640px) {
  .auth-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .header-actions {
    width: 100%;
    justify-content: space-between;
  }

  .mode-nav {
    flex: 1;
    justify-content: stretch;
  }

  .mode-nav button {
    flex: 1;
  }

  .auth-main {
    padding-block: 34px;
  }

  .auth-story h1 {
    font-size: clamp(2.35rem, 13vw, 3.65rem);
  }

  .trust-list,
  blockquote {
    display: none;
  }

  .auth-card,
  .register-panel {
    border-radius: 16px;
    padding: 24px 18px;
  }

  .role-grid {
    grid-template-columns: 1fr;
  }

  .role-surface {
    min-height: 52px;
    justify-content: flex-start;
    padding-inline: 14px;
  }

  .auth-footer {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-panel-enter-active,
  .auth-panel-leave-active {
    transition: none;
  }
}
</style>
