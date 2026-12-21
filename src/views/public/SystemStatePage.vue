<script setup>
import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { useUserStore } from '@/stores'

const props = defineProps({
  status: {
    type: String,
    default: ''
  }
})

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { t } = useI18n()

const code = computed(
  () => props.status || (route.path === '/403' ? '403' : '404')
)
const roleHome = {
  student: '/student/home',
  teacher: '/teacher/home',
  administrator: '/administrator/courseDocking'
}

const primaryDestination = computed(() =>
  userStore.isAuthenticated ? roleHome[userStore.role] || '/' : '/'
)
const canGoBack = computed(
  () => typeof window !== 'undefined' && window.history.length > 1
)

watchEffect(() => {
  if (typeof document === 'undefined') return
  document.title = `${t(`public.system.${code.value}.title`)} · ${t('public.brand.name')}`
})
</script>

<template>
  <section class="system-state" :aria-labelledby="`system-state-${code}`">
    <div class="system-state__code" aria-hidden="true">{{ code }}</div>
    <div class="system-state__copy">
      <p>{{ t(`public.system.${code}.eyebrow`) }}</p>
      <h1 :id="`system-state-${code}`">
        {{ t(`public.system.${code}.title`) }}
      </h1>
      <p>{{ t(`public.system.${code}.body`) }}</p>
      <div>
        <RouterLink :to="primaryDestination">
          {{
            userStore.isAuthenticated
              ? t('public.nav.dashboard')
              : t('public.system.backHome')
          }}
          <span aria-hidden="true">→</span>
        </RouterLink>
        <button v-if="canGoBack" type="button" @click="router.back()">
          {{ t('public.system.goBack') }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.system-state {
  position: relative;
  display: grid;
  width: min(100% - 2rem, 64rem);
  min-height: 34rem;
  margin: clamp(2rem, 7vw, 6rem) auto;
  padding: clamp(2rem, 6vw, 5rem);
  overflow: hidden;
  place-items: center;
  border-radius: var(--radius-lg);
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 83% 17%,
      rgba(179, 66, 52, 0.56),
      transparent 16rem
    ),
    linear-gradient(
      140deg,
      var(--color-ink) 0%,
      var(--color-ink-soft) 65%,
      var(--color-jade-hover) 100%
    );
  box-shadow: var(--shadow-lg);
}

.system-state::after {
  position: absolute;
  right: -5rem;
  bottom: -8rem;
  width: 24rem;
  height: 24rem;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  content: '';
  box-shadow:
    0 0 0 4rem rgba(255, 255, 255, 0.03),
    0 0 0 8rem rgba(255, 255, 255, 0.02);
}

.system-state__code {
  position: absolute;
  top: 50%;
  left: 50%;
  color: rgba(255, 253, 248, 0.06);
  font-family: var(--font-display);
  font-size: clamp(12rem, 35vw, 27rem);
  font-variant-numeric: tabular-nums;
  line-height: 1;
  transform: translate(-50%, -50%);
}

.system-state__copy {
  position: relative;
  z-index: 2;
  max-width: 38rem;
  text-align: center;
}

.system-state__copy > p:first-child {
  margin: 0;
  color: color-mix(in srgb, var(--color-gold) 72%, #fffdf8);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.system-state h1 {
  margin: 0.8rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 6vw, 4.4rem);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 1.06;
}

.system-state__copy > p:nth-child(3) {
  margin: 1rem 0 0;
  color: rgba(255, 253, 248, 0.86);
  line-height: 1.8;
}

.system-state__copy > div {
  display: flex;
  margin-top: 1.9rem;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.system-state a,
.system-state button {
  display: inline-flex;
  min-height: 3rem;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.7rem 1.35rem;
  border-radius: var(--radius-pill);
  font-size: 0.86rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.system-state a:hover,
.system-state button:hover {
  transform: translateY(-1px);
}

.system-state a:active,
.system-state button:active {
  transform: translateY(0) scale(0.985);
}

.system-state a:focus-visible,
.system-state button:focus-visible {
  outline-color: var(--color-focus-dark);
}

.system-state a {
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.system-state a:hover {
  background: var(--color-paper);
}

.system-state button {
  border: 1px solid rgba(255, 253, 248, 0.32);
  color: var(--color-surface);
  background: rgba(255, 253, 248, 0.06);
}

.system-state button:hover {
  border-color: rgba(255, 253, 248, 0.6);
  background: rgba(255, 253, 248, 0.14);
}

@media (max-width: 38rem) {
  .system-state {
    width: min(100% - 1.25rem, 64rem);
    min-height: 30rem;
  }
}
</style>
