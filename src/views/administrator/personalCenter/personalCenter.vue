<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

const route = useRoute()
const { t } = useI18n()

const navigation = computed(() => [
  {
    label: t('administratorOperations.account.password'),
    path: '/administrator/center/changePasswordAdmin'
  },
  {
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
  padding: clamp(26px, 4vw, 42px);
  border-radius: var(--radius-lg);
  color: var(--color-surface);
  background:
    radial-gradient(circle at 92% 15%, rgb(184 138 59 / 28%), transparent 30%),
    var(--color-ink);
  box-shadow: var(--shadow-md);
}

.account-header p {
  margin: 0;
  color: var(--color-gold);
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.18em;
}

.account-header h1 {
  margin: 8px 0 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 4vw, 3rem);
}

.account-header span {
  display: block;
  max-width: 700px;
  margin-top: 10px;
  color: rgb(255 253 247 / 72%);
}

.account-layout {
  display: grid;
  min-width: 0;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 18px;
  margin-top: 18px;
}

.account-navigation {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
  align-self: start;
  padding: 10px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.account-navigation a {
  display: flex;
  min-height: 48px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  text-decoration: none;
  transition: var(--transition-fast);
}

.account-navigation a:hover {
  border-color: var(--color-line);
  color: var(--color-jade);
}

.account-navigation a.active {
  color: var(--color-surface);
  background: var(--color-ink);
}

.account-navigation a span {
  color: var(--color-cinnabar);
}

.account-navigation a.active span {
  color: var(--color-gold);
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
  .account-view-enter-active,
  .account-view-leave-active {
    transition: none;
  }
}

@media (max-width: 760px) {
  .account-layout {
    grid-template-columns: 1fr;
  }

  .account-navigation {
    max-width: 100%;
    flex-direction: row;
    overflow-x: auto;
  }

  .account-navigation a {
    flex: 1 0 max-content;
  }
}
</style>
