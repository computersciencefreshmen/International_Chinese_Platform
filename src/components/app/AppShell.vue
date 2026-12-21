<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
defineProps({
  role: {
    type: String,
    required: true
  }
})
</script>

<template>
  <div class="app-shell" :data-role="role">
    <a class="app-shell__skip-link" href="#app-main-content">
      {{ t('common.skipToContent') }}
    </a>
    <slot name="header" />
    <main id="app-main-content" class="app-shell__main" tabindex="-1">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  isolation: isolate;
  display: flex;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 100vh;
  flex-direction: column;
  overflow-x: clip;
  color: var(--color-ink);
  background:
    radial-gradient(
      circle at 86% 4%,
      rgba(184, 137, 54, 0.09),
      transparent 28rem
    ),
    radial-gradient(
      circle at 12% 18%,
      rgba(36, 94, 83, 0.055),
      transparent 24rem
    ),
    var(--color-paper);
}

.app-shell::before {
  position: fixed;
  z-index: -1;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(15, 38, 43, 0.024) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 38, 43, 0.024) 1px, transparent 1px);
  background-size: 32px 32px;
  content: '';
  mask-image: linear-gradient(to bottom, black, transparent 74%);
}

.app-shell__skip-link {
  position: fixed;
  z-index: 1000;
  top: var(--space-3);
  left: var(--space-3);
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  border-radius: var(--radius-sm);
  padding: 10px 16px;
  color: var(--color-surface);
  background: var(--color-focus);
  box-shadow: var(--shadow-md);
  font-weight: 700;
  text-decoration: none;
  transform: translateY(calc(-100% - var(--space-6)));
  transition: transform var(--transition-fast);
}

.app-shell__skip-link:focus {
  transform: translateY(0);
}

.app-shell__main {
  position: relative;
  z-index: 1;
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}
</style>
