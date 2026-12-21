<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import AppHeader from '@/components/app/AppHeader.vue'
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
    label: t('shell.layouts.teacher.nav.home'),
    path: '/teacher/home',
    matches: '/teacher/home'
  },
  {
    label: t('shell.layouts.teacher.nav.requests'),
    path: '/teacher/teachingDocking',
    matches: '/teacher/teachingDocking'
  },
  {
    label: t('shell.layouts.teacher.nav.courses'),
    path: '/teacher/onlineCourses',
    matches: [
      '/teacher/onlineCourses',
      '/teacher/uploadCourses',
      '/teacher/courseDetails'
    ]
  }
])

const profile = computed(() => userStore.profile || {})
const displayName = computed(
  () => profile.value.displayName || t('shell.layouts.teacher.fallbackName')
)
const avatarUrl = computed(() => profile.value.avatarUrl || defaultAvatar)
const roleLabel = computed(() => t('shell.layouts.teacher.roleLabel'))
const navigationLabel = computed(() =>
  t('shell.layouts.teacher.navigationLabel')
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
  router.push({ path: '/teacher/user', query: { tab: 'notices' } })
}

const openProfile = () => router.push('/teacher/user')

const handleLogout = async () => {
  if (isLoggingOut.value) return

  isLoggingOut.value = true
  try {
    await userStore.logout()
  } catch {
    // 服务端不可达时 store 仍会清除本地会话，继续返回登录页。
  } finally {
    isLoggingOut.value = false
    await router.replace('/login')
  }
}

onMounted(() => {
  void refreshUnread()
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
    void refreshUnread()
  }
)
</script>

<template>
  <AppHeader
    class="teacher-header-nav"
    role="teacher"
    :role-label="roleLabel"
    :navigation="navigation"
    :navigation-label="navigationLabel"
    home-path="/teacher/home"
    :profile-name="displayName"
    :avatar-url="avatarUrl"
    :unread-count="unread"
    :is-logging-out="isLoggingOut"
    @notifications="openNotifications"
    @profile="openProfile"
    @logout="handleLogout"
  />
</template>

<style scoped>
.teacher-header-nav {
  border-bottom-color: var(--color-line-jade);
  box-shadow:
    inset 0 2px 0 var(--color-jade),
    inset 0 -1px 0 rgba(255, 255, 255, 0.72),
    var(--shadow-xs);
}
</style>
