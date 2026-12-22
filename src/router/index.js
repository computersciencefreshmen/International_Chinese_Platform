import { createRouter, createWebHistory } from 'vue-router'

import { useStudentStore, useUserStore } from '@/stores'

const roleHome = {
  student: '/student/home',
  teacher: '/teacher/home',
  administrator: '/administrator/courseDocking'
}

const passwordResetRoute = {
  student: {
    path: '/student/center/changePassword',
    query: { reason: 'temporary-password' }
  },
  teacher: {
    path: '/teacher/user',
    query: { tab: 'security', reason: 'temporary-password' }
  },
  administrator: {
    path: '/administrator/center/changePasswordAdmin',
    query: { reason: 'temporary-password' }
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: () => import('@/components/public/PublicShell.vue'),
      children: [
        {
          path: '',
          name: 'publicHome',
          component: () => import('@/views/public/PublicHome.vue')
        },
        {
          path: 'practice',
          name: 'publicPractice',
          component: () => import('@/views/public/PracticeStudio.vue')
        },
        {
          path: 'digital-human',
          name: 'PublicDigitalHuman',
          component: () => import('@/views/public/DigitalHumanView.vue'),
          meta: { public: true, titleKey: 'public.digitalHuman.metaTitle' }
        },
        {
          path: 'teachers',
          name: 'publicTeachers',
          component: () => import('@/views/public/TeacherDirectory.vue')
        },
        {
          path: 'teachers/:teacherId',
          name: 'publicTeacherDetail',
          component: () => import('@/views/public/PublicTeacherDetail.vue')
        },
        {
          path: 'courses',
          name: 'publicCourses',
          component: () => import('@/views/public/CourseDirectory.vue')
        },
        {
          path: 'courses/:courseId',
          name: 'publicCourseDetail',
          component: () => import('@/views/public/PublicCourseDetail.vue')
        },
        {
          path: 'legal/terms',
          name: 'terms',
          component: () => import('@/views/public/LegalPage.vue')
        },
        {
          path: 'legal/privacy',
          name: 'privacy',
          component: () => import('@/views/public/LegalPage.vue')
        },
        {
          path: 'account-recovery',
          name: 'accountRecovery',
          component: () => import('@/views/public/AccountRecovery.vue')
        },
        {
          path: '403',
          name: 'forbidden',
          component: () => import('@/views/public/SystemStatePage.vue'),
          props: { status: '403' }
        },
        {
          path: '404',
          name: 'notFound',
          component: () => import('@/views/public/SystemStatePage.vue'),
          props: { status: '404' }
        }
      ]
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/login/loginPage.vue')
    },
    {
      path: '/student',
      component: () =>
        import('@/views/student/studentLayout/studentLayout.vue'),
      meta: { requiresAuth: true, role: 'student' },
      redirect: '/student/home',
      children: [
        {
          path: 'home',
          name: 'studentHome',
          component: () =>
            import('@/views/student/studentHomePage/studentHomePage.vue')
        },
        {
          path: 'order',
          name: 'orderTeacher',
          component: () => import('@/views/public/TeacherDirectory.vue')
        },
        {
          path: 'course',
          name: 'onlineCourse',
          component: () =>
            import('@/views/student/onlineCourses/onlineCourses.vue')
        },
        {
          path: 'center',
          name: 'personalCenter',
          redirect: '/student/center/info',
          component: () =>
            import('@/views/student/personalCenter/personalCenter.vue'),
          children: [
            {
              path: 'info',
              name: 'personalInfo',
              component: () =>
                import('@/views/student/personalCenter/personalInfo.vue')
            },
            {
              path: 'changePassword',
              name: 'changePassword',
              component: () =>
                import('@/views/student/personalCenter/changePassword.vue')
            },
            {
              path: 'message',
              name: 'message',
              component: () =>
                import('@/views/student/personalCenter/messageNotice.vue')
            }
          ]
        },
        {
          path: 'chatTurn',
          name: 'chatTurn',
          component: () => import('@/views/student/chatTurn/chatTurn.vue')
        },
        {
          path: 'homeWork',
          name: 'homeWork',
          component: () => import('@/views/student/homeWork/homeWork.vue')
        },
        {
          path: 'teacherDetail',
          name: 'teacherDetail',
          redirect: (to) => {
            const teacherId =
              typeof to.query.teacherId === 'string' ? to.query.teacherId : ''
            return teacherId
              ? { name: 'publicTeacherDetail', params: { teacherId } }
              : { name: 'publicTeachers' }
          }
        },
        {
          path: 'liveClass',
          name: 'liveClass',
          component: () => import('@/views/liveClass/liveClass.vue')
        },
        {
          path: 'digitalHuman',
          name: 'digitalHuman',
          component: () =>
            import('@/views/student/digitalHuman/TeachDetails.vue')
        }
      ]
    },
    {
      path: '/teacher',
      component: () => import('@/views/teacher/LayoutPage/LayoutPage.vue'),
      meta: { requiresAuth: true, role: 'teacher' },
      redirect: '/teacher/home',
      children: [
        {
          path: 'home',
          name: 'home',
          component: () =>
            import('@/views/teacher/teacherHomePage/teacherHomePage.vue')
        },
        {
          path: 'teachingDocking',
          name: 'teachingDocking',
          component: () =>
            import('@/views/teacher/TeachingDockingPage/teachingDockingPage.vue')
        },
        {
          path: 'onlineCourses',
          name: 'onlineCourses',
          component: () =>
            import('@/views/teacher/OnlineCoursesPage/OnlineCoursesPage.vue')
        },
        {
          path: 'user',
          name: 'user',
          component: () => import('@/views/teacher/UserPage/UserPage.vue')
        },
        {
          path: 'uploadCourses',
          name: 'uploadCourses',
          component: () =>
            import('@/views/teacher/UploadCoursesPage/UploadCoursesPage.vue')
        },
        {
          path: 'courseDetails',
          name: 'courseDetails',
          component: () =>
            import('@/views/teacher/CourseDetailsPage/CourseDetailsPage.vue')
        },
        {
          path: 'liveClass',
          name: 'teacherLiveClass',
          component: () => import('@/views/liveClass/liveClass.vue')
        }
      ]
    },
    {
      path: '/administrator',
      component: () =>
        import('@/views/administrator/administratorLayout/administratorLayout.vue'),
      meta: { requiresAuth: true, role: 'administrator' },
      redirect: '/administrator/courseDocking',
      children: [
        {
          path: 'courseDocking',
          name: 'courseDocking',
          component: () =>
            import('@/views/administrator/courseDocking/courseDocking.vue')
        },
        {
          path: 'auditCenter',
          name: 'auditCenter',
          component: () =>
            import('@/views/administrator/auditCenter/auditCenter.vue')
        },
        {
          path: 'dataCenter',
          name: 'dataCenter',
          component: () =>
            import('@/views/administrator/dataCenter/dataCenter.vue')
        },
        {
          path: 'center',
          name: 'center',
          redirect: '/administrator/center/changePasswordAdmin',
          component: () =>
            import('@/views/administrator/personalCenter/personalCenter.vue'),
          children: [
            {
              path: 'changePasswordAdmin',
              name: 'changePasswordAdmin',
              component: () =>
                import('@/views/administrator/personalCenter/changePassword.vue')
            },
            {
              path: 'AdminMessage',
              name: 'AdminMessage',
              component: () =>
                import('@/views/administrator/personalCenter/messageNotice.vue')
            }
          ]
        }
      ]
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: (to) => ({
        path: '/404',
        query: { from: to.fullPath }
      })
    }
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash }
    if (to.path !== from.path) return { top: 0 }
  }
})

router.beforeEach(async (to) => {
  const userStore = useUserStore()
  const studentStore = useStudentStore()
  const authRecord = to.matched.find((record) => record.meta.requiresAuth)
  const needsSynchronousSession = Boolean(authRecord) || to.path === '/login'

  if (needsSynchronousSession) {
    await userStore.restoreSession()
  } else if (!userStore.sessionRestored) {
    void userStore.restoreSession()
  }

  const currentRole = userStore.role

  if (
    userStore.isAuthenticated &&
    currentRole &&
    userStore.profile?.mustResetPassword
  ) {
    const resetRoute = passwordResetRoute[currentRole]
    const onResetRoute =
      to.path === resetRoute.path &&
      (currentRole !== 'teacher' || to.query.tab === 'security')
    if (!onResetRoute) return resetRoute
  }

  if (userStore.isAuthenticated && currentRole === 'student') {
    studentStore.setUserInfo(userStore.profile)
  } else if (!userStore.isAuthenticated) {
    studentStore.clearUserInfo()
  }

  if (to.path === '/login' && userStore.isAuthenticated && currentRole) {
    return roleHome[currentRole] || '/'
  }

  if (!authRecord) return true

  if (!userStore.isAuthenticated || !currentRole) {
    return {
      path: '/login',
      query: {
        redirect: to.fullPath,
        reason: userStore.restoreError ? 'offline' : 'authentication-required'
      }
    }
  }

  const expectedRole = authRecord.meta.role
  if (expectedRole && expectedRole !== currentRole) {
    return {
      path: '/403',
      query: { from: to.fullPath, role: currentRole }
    }
  }

  return true
})

let unauthorizedRedirectInProgress = false

if (typeof window !== 'undefined') {
  window.addEventListener('auth:unauthorized', async (event) => {
    if (unauthorizedRedirectInProgress) return

    unauthorizedRedirectInProgress = true
    try {
      const userStore = useUserStore()
      const studentStore = useStudentStore()
      const currentRoute = router.currentRoute.value

      userStore.clearSession()
      studentStore.clearUserInfo()

      if (currentRoute.path !== '/login') {
        await router.replace({
          path: '/login',
          query: {
            redirect: currentRoute.fullPath,
            reason: event.detail?.reason || 'expired'
          }
        })
      }
    } finally {
      unauthorizedRedirectInProgress = false
    }
  })
}

let chunkRecoveryAttempted = false
router.onError((error) => {
  const message = String(error?.message || '')
  const isChunkFailure =
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed')

  if (
    isChunkFailure &&
    !chunkRecoveryAttempted &&
    typeof window !== 'undefined'
  ) {
    chunkRecoveryAttempted = true
    window.location.reload()
  }
})

export default router
