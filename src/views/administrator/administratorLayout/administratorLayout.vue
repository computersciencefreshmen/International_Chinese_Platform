<script setup>
import { computed, onMounted, ref, watch } from 'vue'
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
const { locale } = useI18n()
const isLoggingOut = ref(false)
const unread = ref(0)

const isEnglish = computed(() => locale.value === 'en')
const navigation = computed(() => {
  const labels = isEnglish.value
    ? ['Course operations', 'Review center', 'Data center']
    : ['课程对接', '审核中心', '数据中心']

  return [
    {
      label: labels[0],
      path: '/administrator/courseDocking',
      matches: '/administrator/courseDocking'
    },
    {
      label: labels[1],
      path: '/administrator/auditCenter',
      matches: '/administrator/auditCenter'
    },
    {
      label: labels[2],
      path: '/administrator/dataCenter',
      matches: '/administrator/dataCenter'
    }
  ]
})

const profile = computed(() => userStore.profile || {})
const displayName = computed(
  () =>
    profile.value.displayName ||
    (isEnglish.value ? 'Platform administrator' : '平台管理员')
)
const avatarUrl = computed(() => profile.value.avatarUrl || defaultAvatar)
const roleLabel = computed(() =>
  isEnglish.value ? 'PLATFORM ADMIN' : '平台管理'
)
const navigationLabel = computed(() =>
  isEnglish.value ? 'Administrator navigation' : '管理员工作台主导航'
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

onMounted(refreshUnread)
watch(
  () => route.fullPath,
  (path) => {
    if (!path.endsWith('/AdminMessage')) refreshUnread()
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

<style scoped>
.logo-button,
.nav-item,
.icon-button {
  border-style: solid;
  cursor: pointer;
}

.logo-button,
.nav-item {
  border-color: transparent;
  background-color: transparent;
}

.nav-item {
  position: relative;
}

.nav-item.active {
  background-color: rgb(147 197 253);
}

.nav-item.active::after {
  position: absolute;
  right: 12px;
  bottom: -5px;
  left: 12px;
  height: 4px;
  border-radius: 9999px;
  background: rgb(147 197 253);
  content: '';
}
</style>
