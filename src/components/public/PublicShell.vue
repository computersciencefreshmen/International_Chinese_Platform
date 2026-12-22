<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { useLocaleStore, useUserStore } from '@/stores'

import BrandMark from './BrandMark.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const localeStore = useLocaleStore()
const { locale, t } = useI18n()

const mobileOpen = ref(false)
const menuButton = ref(null)

const roleHome = {
  student: '/student/home',
  teacher: '/teacher/home',
  administrator: '/administrator/courseDocking'
}

const dashboardPath = computed(() => roleHome[userStore.role] || '/login')

const navItems = computed(() => [
  { to: '/', label: t('public.nav.home') },
  { to: '/practice', label: t('public.nav.practice') },
  { to: '/digital-human', label: t('public.nav.digitalHuman') },
  { to: '/teachers', label: t('public.nav.teachers') },
  { to: '/courses', label: t('public.nav.courses') }
])

const setLocale = (value) => {
  localeStore.setLocale(value)
}

const openLogin = (mode = 'login') => {
  router.push({ path: '/login', query: { mode } })
}

const handleEscape = async () => {
  if (!mobileOpen.value) return
  mobileOpen.value = false
  await nextTick()
  menuButton.value?.focus()
}

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  }
)
</script>

<template>
  <div class="public-shell" @keyup.esc="handleEscape">
    <a class="public-shell__skip" href="#public-main">
      {{ t('public.a11y.skipToContent') }}
    </a>

    <header class="public-shell__header">
      <div class="public-shell__header-inner">
        <RouterLink
          to="/"
          class="public-shell__brand"
          :aria-label="t('public.nav.home')"
        >
          <BrandMark />
        </RouterLink>

        <nav
          class="public-shell__desktop-nav"
          :aria-label="t('public.nav.primary')"
        >
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :class="{
              active:
                route.path === item.to ||
                (item.to !== '/' && route.path.startsWith(`${item.to}/`))
            }"
          >
            {{ item.label }}
          </RouterLink>
        </nav>

        <div class="public-shell__actions">
          <div
            class="public-shell__language"
            :aria-label="t('public.language.label')"
          >
            <button
              type="button"
              :class="{ active: locale === 'zh' }"
              :aria-pressed="locale === 'zh'"
              @click="setLocale('zh')"
            >
              ZH
            </button>
            <button
              type="button"
              :class="{ active: locale === 'en' }"
              :aria-pressed="locale === 'en'"
              @click="setLocale('en')"
            >
              EN
            </button>
          </div>

          <RouterLink
            v-if="userStore.isAuthenticated"
            :to="dashboardPath"
            class="public-shell__dashboard"
          >
            {{ t('public.nav.dashboard') }}
          </RouterLink>
          <template v-else>
            <button
              type="button"
              class="public-shell__login"
              @click="openLogin('login')"
            >
              {{ t('public.nav.signIn') }}
            </button>
            <button
              type="button"
              class="public-shell__register"
              @click="openLogin('register')"
            >
              {{ t('public.nav.createAccount') }}
            </button>
          </template>

          <button
            type="button"
            ref="menuButton"
            class="public-shell__menu"
            :aria-label="t('public.nav.toggleMenu')"
            :aria-expanded="mobileOpen"
            aria-controls="public-mobile-nav"
            @click="mobileOpen = !mobileOpen"
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>

      <nav
        v-show="mobileOpen"
        id="public-mobile-nav"
        class="public-shell__mobile-nav"
        :aria-label="t('public.nav.mobile')"
      >
        <RouterLink v-for="item in navItems" :key="item.to" :to="item.to">
          {{ item.label }} <span aria-hidden="true">↗</span>
        </RouterLink>
        <RouterLink v-if="userStore.isAuthenticated" :to="dashboardPath">
          {{ t('public.nav.dashboard') }} <span aria-hidden="true">↗</span>
        </RouterLink>
        <template v-else>
          <button type="button" @click="openLogin('login')">
            {{ t('public.nav.signIn') }} <span aria-hidden="true">↗</span>
          </button>
          <button type="button" @click="openLogin('register')">
            {{ t('public.nav.createAccount') }}
            <span aria-hidden="true">↗</span>
          </button>
        </template>
      </nav>
    </header>

    <main id="public-main" tabindex="-1">
      <RouterView />
    </main>

    <footer class="public-shell__footer">
      <div class="public-shell__footer-inner">
        <div>
          <BrandMark />
          <p>{{ t('public.footer.mission') }}</p>
        </div>
        <div class="public-shell__footer-links">
          <strong>{{ t('public.footer.explore') }}</strong>
          <RouterLink to="/practice">{{ t('public.nav.practice') }}</RouterLink>
          <RouterLink to="/digital-human">{{
            t('public.nav.digitalHuman')
          }}</RouterLink>
          <RouterLink to="/teachers">{{ t('public.nav.teachers') }}</RouterLink>
          <RouterLink to="/courses">{{ t('public.nav.courses') }}</RouterLink>
          <RouterLink to="/account-recovery">{{
            t('public.footer.support')
          }}</RouterLink>
        </div>
        <div class="public-shell__footer-links">
          <strong>{{ t('public.footer.legal') }}</strong>
          <RouterLink to="/legal/terms">{{
            t('public.footer.terms')
          }}</RouterLink>
          <RouterLink to="/legal/privacy">{{
            t('public.footer.privacy')
          }}</RouterLink>
        </div>
      </div>
      <div class="public-shell__footer-base">
        <span
          >© {{ new Date().getFullYear() }} {{ t('public.brand.name') }}</span
        >
        <span>{{ t('public.footer.beta') }}</span>
      </div>
    </footer>
  </div>
</template>

<style>
.public-shell {
  --public-shadow-sm: var(--shadow-sm);
  --public-shadow-md: var(--shadow-md);
  min-width: 0;
  min-height: 100vh;
  overflow-x: clip;
  color: var(--color-ink);
  font-family: var(--font-body);
  background:
    radial-gradient(circle at 0 0, rgba(184, 137, 54, 0.08), transparent 26rem),
    var(--color-paper);
}

.public-shell *,
.public-shell *::before,
.public-shell *::after {
  box-sizing: border-box;
}

.public-shell button,
.public-shell input,
.public-shell select {
  font: inherit;
}

.public-shell a,
.public-shell button {
  -webkit-tap-highlight-color: transparent;
}

.public-shell a:focus-visible,
.public-shell button:focus-visible,
.public-shell input:focus-visible,
.public-shell select:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.public-shell__skip {
  position: fixed;
  top: 0.75rem;
  left: 0.75rem;
  z-index: 100;
  padding: 0.7rem 1rem;
  border-radius: var(--radius-sm);
  color: #fff;
  background: var(--color-focus);
  transform: translateY(-180%);
}

.public-shell__skip:focus {
  transform: translateY(0);
}

.public-shell__header {
  position: sticky;
  top: 0;
  z-index: 30;
  border-bottom: 1px solid var(--color-line);
  background: rgba(255, 253, 248, 0.88);
  backdrop-filter: blur(20px) saturate(140%);
  box-shadow: 0 1px 0 rgba(15, 38, 43, 0.04);
}

.public-shell__header-inner,
.public-shell__footer-inner,
.public-shell__footer-base {
  width: min(100% - 2rem, var(--content-max));
  margin-inline: auto;
}

.public-shell__header-inner {
  display: flex;
  min-height: var(--header-height);
  align-items: center;
  gap: 1.5rem;
}

.public-shell__brand {
  flex: 0 1 15rem;
  min-width: 0;
  color: var(--color-ink);
  text-decoration: none;
}

.public-shell__desktop-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  margin-inline: auto;
}

.public-shell__desktop-nav a {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.55rem 0.9rem;
  border-radius: var(--radius-pill);
  color: var(--color-ink-muted);
  font-size: 0.86rem;
  font-weight: 600;
  white-space: nowrap;
  text-decoration: none;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.public-shell__desktop-nav a:hover {
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

.public-shell__desktop-nav a.active {
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
  font-weight: 700;
}

.public-shell__desktop-nav a.active::after {
  position: absolute;
  bottom: 0.38rem;
  left: 50%;
  width: 1.1rem;
  height: 2px;
  border-radius: var(--radius-pill);
  background: var(--color-jade);
  transform: translateX(-50%);
  content: '';
}

.public-shell__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.55rem;
}

.public-shell__language {
  display: inline-flex;
  padding: 0.2rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  background: var(--color-paper-tint);
}

.public-shell__language button {
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.35rem;
  border: 0;
  border-radius: var(--radius-pill);
  color: var(--color-ink-muted);
  font-size: 0.75rem;
  font-weight: 700;
  background: transparent;
  cursor: pointer;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.public-shell__language button.active {
  color: var(--color-surface);
  background: var(--color-ink);
  box-shadow: var(--shadow-xs);
}

.public-shell__login,
.public-shell__register,
.public-shell__dashboard {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  padding: 0.6rem 1.05rem;
  border-radius: var(--radius-pill);
  font-size: 0.84rem;
  font-weight: 600;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.public-shell__login {
  border: 1px solid transparent;
  color: var(--color-ink);
  background: transparent;
}

.public-shell__login:hover {
  border-color: var(--color-line);
  background: var(--color-paper-tint);
}

.public-shell__register,
.public-shell__dashboard {
  border: 1px solid var(--color-jade);
  color: var(--color-surface);
  background: var(--color-jade);
  box-shadow: 0 2px 8px rgba(36, 94, 83, 0.2);
}

.public-shell__register:hover,
.public-shell__dashboard:hover {
  border-color: var(--color-jade-hover);
  background: var(--color-jade-hover);
  box-shadow: 0 4px 12px rgba(27, 75, 66, 0.26);
  transform: translateY(-1px);
}

.public-shell__register:active,
.public-shell__dashboard:active,
.public-shell__login:active {
  transform: translateY(0) scale(0.985);
}

.public-shell__menu {
  display: none;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0.7rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.public-shell__menu:hover {
  border-color: var(--color-jade);
  background: var(--color-paper-tint);
}

.public-shell__menu span {
  display: block;
  width: 100%;
  height: 2px;
  margin: 0.25rem 0;
  border-radius: var(--radius-pill);
  background: var(--color-ink);
}

.public-shell__mobile-nav {
  display: none;
}

.public-shell__footer {
  color: rgba(255, 253, 248, 0.88);
  background: linear-gradient(180deg, var(--color-ink) 0%, #0a1b1f 100%);
  border-top: 1px solid rgba(255, 253, 248, 0.08);
}

.public-shell__footer-inner {
  display: grid;
  padding: 3.5rem 0;
  grid-template-columns: minmax(0, 1.7fr) repeat(2, minmax(8rem, 0.65fr));
  gap: 3rem;
}

.public-shell__footer .brand-mark__word strong {
  color: var(--color-surface);
}

.public-shell__footer .brand-mark__word small,
.public-shell__footer p,
.public-shell__footer a {
  color: rgba(255, 253, 248, 0.82);
}

.public-shell__footer a:focus-visible {
  outline-color: var(--color-focus-dark);
}

.public-shell__footer p {
  max-width: 31rem;
  margin: 1rem 0 0;
  line-height: 1.8;
}

.public-shell__footer-links {
  display: grid;
  align-content: start;
  gap: 0.5rem;
}

.public-shell__footer-links strong {
  margin-bottom: 0.45rem;
  color: var(--color-surface);
  font-family: var(--font-display);
  font-weight: 700;
}

.public-shell__footer-links a {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  text-decoration: none;
  text-underline-offset: 0.28em;
  transition:
    color var(--transition-fast),
    transform var(--transition-fast);
}

.public-shell__footer-links a:hover {
  color: #ffffff;
  text-decoration: underline;
  transform: translateX(2px);
}

.public-shell__footer-base {
  display: flex;
  padding: 1.1rem 0 1.65rem;
  justify-content: space-between;
  gap: 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  color: rgba(255, 253, 248, 0.78);
  font-size: 0.75rem;
}

@media (max-width: 72rem) {
  .public-shell__header-inner {
    gap: 0.75rem;
  }

  .public-shell__brand {
    flex: 0 1 12rem;
  }

  .public-shell__desktop-nav {
    gap: 0.15rem;
  }

  .public-shell__desktop-nav a {
    padding: 0.5rem 0.72rem;
    font-size: 0.82rem;
  }

  .public-shell__login,
  .public-shell__register,
  .public-shell__dashboard {
    padding: 0.55rem 0.85rem;
    font-size: 0.8rem;
  }
}

@media (max-width: 62rem) {
  .public-shell__desktop-nav,
  .public-shell__login,
  .public-shell__register,
  .public-shell__dashboard {
    display: none;
  }

  .public-shell__actions {
    margin-left: auto;
  }

  .public-shell__menu {
    display: block;
  }

  .public-shell__mobile-nav {
    display: grid;
    width: min(100% - 2rem, var(--content-max));
    margin: 0 auto;
    padding: 0.75rem 0 1.1rem;
    border-top: 1px solid var(--color-line);
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.55rem;
  }

  .public-shell__mobile-nav a,
  .public-shell__mobile-nav button {
    display: flex;
    min-height: 3.1rem;
    align-items: center;
    justify-content: space-between;
    padding: 0.75rem 0.95rem;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-sm);
    color: var(--color-ink);
    font-weight: 600;
    text-align: left;
    text-decoration: none;
    background: var(--color-surface);
    box-shadow: var(--shadow-xs);
    transition:
      border-color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .public-shell__mobile-nav a:hover,
  .public-shell__mobile-nav button:hover,
  .public-shell__mobile-nav a.router-link-active {
    border-color: var(--color-jade);
    background: var(--color-jade-soft);
    color: var(--color-jade-hover);
  }
}

@media (max-width: 42rem) {
  .public-shell__header-inner {
    gap: 0.65rem;
  }

  .public-shell__header-inner,
  .public-shell__footer-inner,
  .public-shell__footer-base,
  .public-shell__mobile-nav {
    width: min(100% - 1.25rem, var(--content-max));
  }

  .public-shell__brand .brand-mark__word small {
    display: none;
  }

  .public-shell__footer-inner {
    grid-template-columns: 1fr 1fr;
    gap: 2rem 1rem;
  }

  .public-shell__footer-inner > div:first-child {
    grid-column: 1 / -1;
  }

  .public-shell__footer-base {
    flex-direction: column;
  }
}

@media (max-width: 25rem) {
  .public-shell__brand .brand-mark__word strong {
    font-size: 0.92rem;
  }
  .public-shell__brand .brand-mark__word small {
    display: none;
  }

  .public-shell__mobile-nav {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .public-shell *,
  .public-shell *::before,
  .public-shell *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
</style>
