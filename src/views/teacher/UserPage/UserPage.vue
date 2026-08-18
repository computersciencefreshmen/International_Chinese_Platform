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
  background: var(--color-surface, #fffdf7);
}

nav {
  position: sticky;
  z-index: 5;
  top: var(--app-header-height, 72px);
  display: flex;
  gap: 2px;
  overflow-x: auto;
  border-bottom: 1px solid var(--color-line, rgba(23, 44, 53, 0.16));
  padding: 12px clamp(16px, 4vw, 52px) 0;
  background: rgba(255, 253, 247, 0.94);
  backdrop-filter: blur(10px);
}

button {
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-bottom: 3px solid transparent;
  padding: 11px 18px;
  color: var(--color-text-muted, #66757b);
  white-space: nowrap;
  background: transparent;
  cursor: pointer;
  font-family: var(--font-display);
}

button:hover,
button.active {
  border-color: var(--color-cinnabar, #b64738);
  color: var(--color-ink, #172c35);
}

button.active {
  font-weight: 700;
}

button:focus-visible {
  border-radius: var(--radius-control, 10px);
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 2px;
}
</style>
