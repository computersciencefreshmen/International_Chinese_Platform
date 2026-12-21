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
    label: t('shell.layouts.student.nav.home'),
    path: '/student/home',
    matches: '/student/home'
  },
  {
    label: t('shell.layouts.student.nav.teachers'),
    path: '/student/order',
    matches: ['/student/order', '/student/teacherDetail']
  },
  {
    label: t('shell.layouts.student.nav.courses'),
    path: '/student/course',
    matches: '/student/course'
  },
  {
    label: t('shell.layouts.student.nav.conversation'),
    path: '/student/chatTurn',
    matches: ['/student/chatTurn', '/student/digitalHuman']
  },
  {
    label: t('shell.layouts.student.nav.homework'),
    path: '/student/homeWork',
    matches: '/student/homeWork'
  }
])

const profile = computed(() => userStore.profile || {})
const avatar = computed(() => profile.value.avatarUrl || defaultAvatar)
const displayName = computed(
  () => profile.value.displayName || t('shell.layouts.student.fallbackName')
)
const roleLabel = computed(() => t('shell.layouts.student.roleLabel'))
const navigationLabel = computed(() =>
  t('shell.layouts.student.navigationLabel')
)
const isFluidPage = computed(() => route.path === '/student/liveClass')

async function refreshUnread() {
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

function handleNotificationsUpdated(event) {
  if (typeof event?.detail?.unreadCount === 'number') {
    unread.value = Math.max(0, event.detail.unreadCount)
    return
  }
  void refreshUnread()
}

function openNotifications() {
  router.push('/student/center/message')
}

function openProfile() {
  router.push('/student/center/info')
}

async function handleLogout() {
  if (isLoggingOut.value) return
  isLoggingOut.value = true
  try {
    await userStore.logout()
  } catch {
    // 本地会话仍由 store 清理，保证用户可以安全离开工作台。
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
  <AppShell role="student">
    <template #header>
      <AppHeader
        role="student"
        :role-label="roleLabel"
        :navigation="navigation"
        :navigation-label="navigationLabel"
        home-path="/student/home"
        :profile-name="displayName"
        :avatar-url="avatar"
        :unread-count="unread"
        :is-logging-out="isLoggingOut"
        @notifications="openNotifications"
        @profile="openProfile"
        @logout="handleLogout"
      />
    </template>

    <PageContainer
      class="student-layout__container"
      :fluid="isFluidPage"
      :padded="!isFluidPage"
    >
      <RouterView />
    </PageContainer>
  </AppShell>
</template>

<style scoped>
.student-layout__container {
  min-width: 0;
}
</style>
