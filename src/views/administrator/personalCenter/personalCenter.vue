<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

const route = useRoute()
const { t } = useI18n()

const navigation = computed(() => [
  {
    id: 'security',
    label: t('administratorOperations.account.password'),
    path: '/administrator/center/changePasswordAdmin'
  },
  {
    id: 'notices',
    label: t('administratorOperations.account.notifications'),
    path: '/administrator/center/AdminMessage'
  }
])
const isActive = (path) => route.path === path
</script>

<template>
  <section class="account-center">
    <header class="account-header">
      <p>{{ t('administratorOperations.account.eyebrow') }}</p>
      <h1>{{ t('administratorOperations.account.title') }}</h1>
      <span>{{ t('administratorOperations.account.description') }}</span>
    </header>

    <div class="account-layout">
      <nav
        class="account-navigation"
        :aria-label="t('administratorOperations.account.navigationLabel')"
      >
        <RouterLink
          v-for="item in navigation"
          :key="item.path"
          :to="item.path"
          :class="{ active: isActive(item.path) }"
          :aria-current="isActive(item.path) ? 'page' : undefined"
          :data-testid="`account-tab-${item.id}`"
        >
          {{ item.label }}
          <span aria-hidden="true">→</span>
        </RouterLink>
      </nav>

      <section class="account-content">
        <RouterView v-slot="{ Component }">
          <Transition name="account-view" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </section>
    </div>
  </section>
</template>

<style scoped>
.account-center {
  width: 100%;
  min-width: 0;
  color: var(--color-ink);
}

.account-header {
  position: relative;
  overflow: hidden;
  padding: clamp(26px, 4vw, 42px);
  border-radius: var(--radius-xl);
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 90% 15%,
      rgba(184, 137, 54, 0.24),
      transparent 34%
    ),
    linear-gradient(128deg, var(--color-ink), var(--color-ink-soft));
  box-shadow: var(--shadow-md);
}

.account-header p {
  margin: 0;
  color: #e6c684;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.account-header h1 {
  margin: 10px 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3.8vw, 2.85rem);
  font-weight: 700;
  line-height: 1.15;
}

.account-header span {
  display: block;
  max-width: 700px;
  margin-top: 12px;
  color: rgba(255, 253, 248, 0.82);
  line-height: 1.65;
}

.account-layout {
  display: grid;
  min-width: 0;
  grid-template-columns: 236px minmax(0, 1fr);
  gap: var(--space-5);
  margin-top: var(--space-5);
}

.account-navigation {
  position: sticky;
  top: calc(var(--header-height, 72px) + var(--space-5));
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 6px;
  align-self: start;
  padding: 10px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.account-navigation a {
  display: flex;
  min-height: 46px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: var(--color-ink-muted);
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.account-navigation a:hover {
  border-color: var(--color-line);
  color: var(--color-jade-hover);
  background: var(--color-paper-tint);
}

.account-navigation a.active {
  border-color: var(--color-ink);
  color: var(--color-surface);
  background: var(--color-ink);
  box-shadow: var(--shadow-xs);
}

.account-navigation a:active {
  transform: scale(0.985);
}

.account-navigation a:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}

.account-navigation a span {
  color: var(--color-cinnabar);
  transition: transform var(--transition-fast);
}

.account-navigation a:hover span {
  transform: translateX(2px);
}

.account-navigation a.active span {
  color: #e6c684;
}

.account-content {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.account-view-enter-active,
.account-view-leave-active {
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.account-view-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.account-view-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (prefers-reduced-motion: reduce) {
  .account-navigation a,
  .account-navigation a span,
  .account-view-enter-active,
  .account-view-leave-active {
    transition: none;
  }
}

@media (max-width: 760px) {
  .account-header {
    padding: 24px 20px;
    border-radius: var(--radius-lg);
  }

  .account-layout {
    grid-template-columns: 1fr;
  }

  .account-navigation {
    position: static;
    max-width: 100%;
    flex-direction: row;
    overflow-x: auto;
  }

  .account-navigation a {
    flex: 1 0 max-content;
  }

  .account-content {
    border-radius: var(--radius-md);
  }
}
</style>
