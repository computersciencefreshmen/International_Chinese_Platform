<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import AppHeader from '@/components/app/AppHeader.vue'
import defaultAvatar from '@/assets/student/avatar-default.svg'
import { getNotifications } from '@/api/platform'
import { useUserStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { locale } = useI18n()
const isLoggingOut = ref(false)
const unread = ref(0)

const isEnglish = computed(() => locale.value === 'en')
const navigation = computed(() => {
  const labels = isEnglish.value
    ? ['Overview', 'Teaching requests', 'Courses']
    : ['工作首页', '授课对接', '网络课程']

  return [
    {
      label: labels[0],
      path: '/teacher/home',
      matches: '/teacher/home'
    },
    {
      label: labels[1],
      path: '/teacher/teachingDocking',
      matches: '/teacher/teachingDocking'
    },
    {
      label: labels[2],
      path: '/teacher/onlineCourses',
      matches: [
        '/teacher/onlineCourses',
        '/teacher/uploadCourses',
        '/teacher/courseDetails'
      ]
    }
  ]
})

const profile = computed(() => userStore.profile || {})
const displayName = computed(
  () => profile.value.displayName || (isEnglish.value ? 'Teacher' : '教师用户')
)
const avatarUrl = computed(() => profile.value.avatarUrl || defaultAvatar)
const roleLabel = computed(() =>
  isEnglish.value ? 'TEACHING STUDIO' : '教师工作室'
)
const navigationLabel = computed(() =>
  isEnglish.value ? 'Teacher workspace navigation' : '教师工作台主导航'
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

const openNotifications = () => {
  unread.value = 0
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

onMounted(refreshUnread)
watch(
  () => route.fullPath,
  (path) => {
    if (!path.includes('tab=notices')) refreshUnread()
  }
)
</script>

<template>
  <AppHeader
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
.logo-container,
.message-button {
  border: 0;
  background-color: transparent;
  cursor: pointer;
}
</style>
