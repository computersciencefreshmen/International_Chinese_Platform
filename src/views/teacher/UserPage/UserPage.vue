<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import NotificationCenter from '@/components/account/NotificationCenter.vue'
import PasswordForm from '@/components/account/PasswordForm.vue'
import ProfileForm from '@/components/account/ProfileForm.vue'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const tabs = computed(() => [
  { id: 'profile', label: t('accountOperations.tabs.profile') },
  { id: 'security', label: t('accountOperations.tabs.security') },
  { id: 'notices', label: t('accountOperations.tabs.notifications') }
])

const normalizeTab = (value) => {
  const candidate = Array.isArray(value) ? value[0] : value
  return ['profile', 'security', 'notices'].includes(candidate)
    ? candidate
    : 'profile'
}

const activeTab = computed({
  get: () => normalizeTab(route.query.tab),
  set: (tab) => {
    router.push({
      path: route.path,
      query: { ...route.query, tab: normalizeTab(tab) }
    })
  }
})
</script>

<template>
  <div class="teacher-account">
    <nav :aria-label="t('accountOperations.tabs.navigationLabel')">
      <button
        v-for="item in tabs"
        :key="item.id"
        type="button"
        :class="{ active: activeTab === item.id }"
        :aria-current="activeTab === item.id ? 'page' : undefined"
        :data-testid="`account-tab-${item.id}`"
        @click="activeTab = item.id"
      >
        {{ item.label }}
      </button>
    </nav>
    <KeepAlive>
      <ProfileForm v-if="activeTab === 'profile'" />
      <PasswordForm v-else-if="activeTab === 'security'" />
      <NotificationCenter v-else />
    </KeepAlive>
  </div>
</template>

<style scoped>
.teacher-account {
  min-height: 100%;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

nav {
  position: sticky;
  z-index: 5;
  top: var(--header-height, 72px);
  display: flex;
  gap: var(--space-2);
  overflow-x: auto;
  border-bottom: 1px solid var(--color-line);
  padding: 12px clamp(16px, 4vw, 40px) 0;
  background: rgba(255, 253, 248, 0.92);
  backdrop-filter: blur(18px) saturate(140%);
}

button {
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-bottom: 3px solid transparent;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  padding: 10px 18px;
  color: var(--color-ink-muted);
  white-space: nowrap;
  background: transparent;
  cursor: pointer;
  font-family: var(--font-display);
  font-size: 0.95rem;
  font-weight: 600;
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

button:hover {
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

button.active {
  border-color: var(--color-cinnabar);
  color: var(--color-ink);
  font-weight: 700;
}

button:active {
  transform: scale(0.985);
}

button:focus-visible {
  border-radius: var(--radius-xs);
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}

@media (max-width: 640px) {
  .teacher-account {
    border-radius: var(--radius-md);
  }
}

@media (prefers-reduced-motion: reduce) {
  button {
    transition: none;
  }
}
</style>
