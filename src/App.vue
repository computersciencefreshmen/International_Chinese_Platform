<script setup>
import { onErrorCaptured, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocaleStore } from '@/stores'

const localeStore = useLocaleStore()
const { t } = useI18n()
const hasRenderError = ref(false)

localeStore.initialize()

onErrorCaptured((error, instance, info) => {
  console.error('Application render error', { error, instance, info })
  hasRenderError.value = true
  return false
})

function reloadApplication() {
  window.location.reload()
}
</script>

<template>
  <a v-if="hasRenderError" class="skip-link" href="#main-content">
    {{ t('a11y.skipToContent') }}
  </a>

  <main v-if="hasRenderError" id="main-content" class="fatal-state">
    <section class="fatal-state__card">
      <p class="fatal-state__mark" aria-hidden="true">文</p>
      <p class="fatal-state__eyebrow">
        {{ t('system.errorBoundary.eyebrow') }}
      </p>
      <h1>{{ t('system.errorBoundary.title') }}</h1>
      <p class="fatal-state__description">
        {{ t('system.errorBoundary.description') }}
      </p>
      <button type="button" @click="reloadApplication">
        {{ t('system.errorBoundary.reload') }}
      </button>
    </section>
  </main>

  <router-view v-else />
</template>

<style scoped>
.skip-link {
  position: fixed;
  z-index: 10000;
  top: var(--space-3);
  left: var(--space-3);
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  border-radius: var(--radius-sm);
  padding: 10px 16px;
  color: var(--color-surface);
  background: var(--color-ink);
  box-shadow: var(--shadow-md);
  font-weight: 600;
  text-decoration: none;
  transform: translateY(-180%);
  transition: transform var(--transition-fast);
}

.skip-link:focus {
  transform: translateY(0);
}

.fatal-state {
  display: grid;
  min-height: 100dvh;
  padding: var(--space-6);
  place-content: center;
  color: var(--color-ink);
  background:
    radial-gradient(
      circle at 80% 15%,
      rgba(184, 137, 54, 0.1),
      transparent 28rem
    ),
    var(--color-paper);
}

.fatal-state__card {
  width: min(100%, 540px);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: clamp(28px, 5vw, 44px);
  text-align: center;
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.fatal-state__mark {
  display: grid;
  width: 64px;
  height: 64px;
  margin: 0 auto var(--space-6);
  border: 1px solid rgba(179, 66, 52, 0.35);
  border-radius: var(--radius-md);
  place-items: center;
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
  font-family: var(--font-display);
  font-size: 1.875rem;
  font-weight: 700;
}

.fatal-state__eyebrow {
  margin: 0;
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.fatal-state h1 {
  margin: var(--space-2) 0 var(--space-3);
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 5vw, 2.5rem);
  font-weight: 700;
  line-height: 1.18;
}

.fatal-state__description {
  max-width: 44ch;
  margin: 0 auto;
  color: var(--color-ink-muted);
  line-height: 1.7;
}

.fatal-state button {
  min-height: 44px;
  margin: var(--space-6) auto 0;
  border: 1px solid var(--color-jade);
  border-radius: var(--radius-pill);
  padding: 0 24px;
  color: #fffdf8;
  background: var(--color-jade);
  font-weight: 600;
  box-shadow: var(--shadow-xs);
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.fatal-state button:hover {
  border-color: var(--color-jade-hover);
  background: var(--color-jade-hover);
  transform: translateY(-1px);
}

.fatal-state button:active {
  transform: translateY(0) scale(0.985);
}
</style>
