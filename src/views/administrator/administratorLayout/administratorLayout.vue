<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import AppHeader from '@/components/app/AppHeader.vue'
import AppShell from '@/components/app/AppShell.vue'
import PageContainer from '@/components/app/PageContainer.vue'
import defaultAvatar from '@/assets/student/avatar-default.svg'
import { getNotifications } from '@/api/platform'
import { useUserStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { t } = useI18n()
const isLoggingOut = ref(false)
const unread = ref(0)

const navigation = computed(() => [
  {
    label: t('shell.layouts.administrator.nav.operations'),
    path: '/administrator/courseDocking',
    matches: '/administrator/courseDocking'
  },
  {
    label: t('shell.layouts.administrator.nav.reviews'),
    path: '/administrator/auditCenter',
    matches: '/administrator/auditCenter'
  },
  {
    label: t('shell.layouts.administrator.nav.data'),
    path: '/administrator/dataCenter',
    matches: '/administrator/dataCenter'
  }
])

const profile = computed(() => userStore.profile || {})
const displayName = computed(
  () =>
    profile.value.displayName || t('shell.layouts.administrator.fallbackName')
)
const avatarUrl = computed(() => profile.value.avatarUrl || defaultAvatar)
const roleLabel = computed(() => t('shell.layouts.administrator.roleLabel'))
const navigationLabel = computed(() =>
  t('shell.layouts.administrator.navigationLabel')
)

const refreshUnread = async () => {
  if (!userStore.isAuthenticated) return
  try {
    const data = await getNotifications({
      status: 'unread',
      page: 1,
      pageSize: 1
    })
    unread.value = Number(data?.unread || 0)
  } catch {
    unread.value = 0
  }
}

const handleNotificationsUpdated = (event) => {
  if (typeof event?.detail?.unreadCount === 'number') {
    unread.value = Math.max(0, event.detail.unreadCount)
    return
  }
  void refreshUnread()
}

const openNotifications = () => {
  router.push('/administrator/center/AdminMessage')
}

const openProfile = () =>
  router.push('/administrator/center/changePasswordAdmin')

const handleLogout = async () => {
  if (isLoggingOut.value) return

  isLoggingOut.value = true
  try {
    await userStore.logout()
  } catch {
    // 即使退出接口暂时不可用，store 也会清除本地会话。
  } finally {
    isLoggingOut.value = false
    await router.replace('/login')
  }
}

onMounted(() => {
  refreshUnread()
  if (typeof window !== 'undefined') {
    window.addEventListener('notifications:updated', handleNotificationsUpdated)
  }
})
onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener(
      'notifications:updated',
      handleNotificationsUpdated
    )
  }
})
watch(
  () => route.fullPath,
  () => {
    refreshUnread()
  }
)
</script>

<template>
  <AppShell role="administrator">
    <template #header>
      <AppHeader
        role="administrator"
        :role-label="roleLabel"
        :navigation="navigation"
        :navigation-label="navigationLabel"
        home-path="/administrator/courseDocking"
        :profile-name="displayName"
        :avatar-url="avatarUrl"
        :unread-count="unread"
        :is-logging-out="isLoggingOut"
        @notifications="openNotifications"
        @profile="openProfile"
        @logout="handleLogout"
      />
    </template>

    <PageContainer>
      <RouterView />
    </PageContainer>
  </AppShell>
</template>
