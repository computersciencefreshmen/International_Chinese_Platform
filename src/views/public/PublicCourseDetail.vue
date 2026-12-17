<script setup>
import { computed, ref, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { getCourse } from '@/api/platform'
import EditorialCover from '@/components/public/EditorialCover.vue'
import PublicAsyncState from '@/components/public/PublicAsyncState.vue'
import { usePublicMeta } from '@/components/public/usePublicMeta'
import { useUserStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { t, locale } = useI18n()

const course = ref(null)
const status = ref('loading')
const failure = ref('load')

const roleHome = {
  teacher: '/teacher/home',
  administrator: '/administrator/courseDocking'
}

usePublicMeta(
  'public.courseDetail.metaTitle',
  'public.courseDetail.metaDescription'
)

const levelLabel = computed(() =>
  t(`public.course.levels.${course.value?.level || 'all'}`)
)

const referencePrice = computed(() => {
  const cents = Number(course.value?.priceCents)
  if (!Number.isFinite(cents) || cents <= 0) return t('public.course.free')
  return new Intl.NumberFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(cents / 100)
})

const teacherDestination = computed(() => {
  if (!course.value?.teacher?.id) return '/teachers'
  return {
    name: 'publicTeacherDetail',
    params: { teacherId: course.value.teacher.id },
    query: { courseId: course.value.id }
  }
})

const bookingDestination = computed(() => {
  if (!course.value?.teacher?.id) return '/teachers'
  if (roleHome[userStore.role]) return roleHome[userStore.role]
  const destination = {
    ...teacherDestination.value,
    query: { courseId: course.value.id, intent: 'book' }
  }
  return userStore.isAuthenticated
    ? destination
    : {
        path: '/login',
        query: { mode: 'login', redirect: router.resolve(destination).fullPath }
      }
})

const bookingLabel = computed(() => {
  if (!course.value?.teacher?.id) return t('public.home.findTeacher')
  if (roleHome[userStore.role])
    return t('public.teacherDetail.returnToWorkspace')
  return userStore.isAuthenticated
    ? t('public.teacherDetail.requestBooking')
    : t('public.teacherDetail.signInToBook')
})

let latestRequest = 0

const loadCourse = async () => {
  const requestId = ++latestRequest
  status.value = 'loading'
  failure.value = 'load'
  course.value = null
  try {
    const result = await getCourse(route.params.courseId)
    if (requestId !== latestRequest) return
    course.value = result
    status.value = 'ready'
  } catch (error) {
    if (requestId !== latestRequest) return
    failure.value =
      Number(error?.response?.status) === 404 ? 'notFound' : 'load'
    status.value = 'error'
  }
}

watch(
  () => route.params.courseId,
  () => loadCourse(),
  { immediate: true }
)

watchEffect(() => {
  if (typeof document === 'undefined' || !course.value?.title) return
  document.title = `${course.value.title} · ${t('public.brand.name')}`
})
</script>

<template>
  <div class="course-detail-page">
    <PublicAsyncState
      v-if="status !== 'ready'"
      :state="status"
      :title="
        status === 'loading'
          ? t('public.courseDetail.loading')
          : failure === 'notFound'
            ? t('public.courseDetail.notFoundTitle')
            : t('public.common.courseLoadErrorTitle')
      "
      :description="
        status === 'error'
          ? failure === 'notFound'
            ? t('public.courseDetail.notFoundBody')
            : t('public.common.loadErrorBody')
          : ''
      "
      :action-label="
        status === 'error'
          ? failure === 'notFound'
            ? t('public.courseDetail.backToCourses')
            : t('public.common.retry')
          : ''
      "
      @action="failure === 'notFound' ? $router.push('/courses') : loadCourse()"
    />

    <template v-else>
      <nav
        class="detail-breadcrumb"
        :aria-label="t('public.common.breadcrumb')"
      >
        <RouterLink to="/">{{ t('public.nav.home') }}</RouterLink>
        <span aria-hidden="true">/</span>
        <RouterLink to="/courses">{{ t('public.nav.courses') }}</RouterLink>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{{ course.title }}</span>
      </nav>

      <section class="course-hero" aria-labelledby="course-title">
        <div class="course-hero__cover">
          <EditorialCover
            :src="course.coverUrl"
            :alt="course.title || t('public.course.untitled')"
            :category="course.category"
          />
        </div>
        <div class="course-hero__content">
          <div class="course-hero__labels">
            <span>{{ course.category }}</span>
            <span>{{ levelLabel }}</span>
          </div>
          <h1 id="course-title">{{ course.title }}</h1>
          <p>{{ course.summary || t('public.course.summaryPending') }}</p>

          <dl class="course-hero__facts">
            <div>
              <dt>{{ t('public.course.duration') }}</dt>
              <dd>
                {{
                  t('public.course.minutes', {
                    count: Number(course.durationMinutes) || 0
                  })
                }}
              </dd>
            </div>
            <div>
              <dt>{{ t('public.courseDetail.suggestedCapacity') }}</dt>
              <dd>
                {{
                  t('public.courseDetail.learners', {
                    count: Number(course.capacity) || 0
                  })
                }}
              </dd>
            </div>
            <div>
              <dt>{{ t('public.course.referencePrice') }}</dt>
              <dd>{{ referencePrice }}</dd>
            </div>
          </dl>

          <div class="course-hero__actions">
            <RouterLink :to="bookingDestination" class="course-hero__primary">
              {{ bookingLabel }}
              <span aria-hidden="true">→</span>
            </RouterLink>
            <RouterLink
              v-if="userStore.isAuthenticated && userStore.role === 'student'"
              to="/student/course"
              class="course-hero__secondary"
            >
              {{ t('public.courseDetail.openLearningSpace') }}
            </RouterLink>
            <RouterLink
              v-else
              :to="teacherDestination"
              class="course-hero__secondary"
            >
              {{ t('public.courseDetail.meetTeacher') }}
            </RouterLink>
          </div>
          <p class="course-hero__notice">
            {{ t('public.courseDetail.noPurchaseNotice') }}
          </p>
        </div>
      </section>

      <section class="course-main">
        <article class="course-description">
          <p class="detail-eyebrow">
            {{ t('public.courseDetail.overviewEyebrow') }}
          </p>
          <h2>{{ t('public.courseDetail.overviewTitle') }}</h2>
          <p>
            {{
              course.description || t('public.courseDetail.descriptionPending')
            }}
          </p>
        </article>

        <aside class="course-teacher" aria-labelledby="course-teacher-title">
          <p class="detail-eyebrow">
            {{ t('public.courseDetail.teacherEyebrow') }}
          </p>
          <div class="course-teacher__profile">
            <div class="course-teacher__avatar">
              <img
                v-if="course.teacher?.avatarUrl"
                :src="course.teacher.avatarUrl"
                :alt="course.teacher.displayName"
                width="72"
                height="72"
                loading="lazy"
                decoding="async"
              />
              <span v-else>{{
                course.teacher?.displayName?.slice(0, 1) || '—'
              }}</span>
            </div>
            <div>
              <h2 id="course-teacher-title">
                {{ course.teacher?.displayName || '—' }}
              </h2>
              <p>{{ course.teacher?.title || course.teacher?.school || '' }}</p>
            </div>
          </div>
          <p>{{ t('public.courseDetail.verifiedTeacherNote') }}</p>
          <RouterLink :to="teacherDestination">
            {{ t('public.courseDetail.viewTeacherProfile') }}
            <span aria-hidden="true">→</span>
          </RouterLink>
        </aside>
      </section>

      <section class="course-next-step">
        <div>
          <p class="detail-eyebrow">
            {{ t('public.courseDetail.nextEyebrow') }}
          </p>
          <h2>{{ t('public.courseDetail.nextTitle') }}</h2>
          <p>{{ t('public.courseDetail.nextBody') }}</p>
        </div>
        <RouterLink :to="teacherDestination">
          {{ t('public.courseDetail.meetTeacher') }}
          <span aria-hidden="true">→</span>
        </RouterLink>
      </section>
    </template>
  </div>
</template>

<style scoped>
.course-detail-page {
  width: min(100% - 2rem, 80rem);
  min-height: 70vh;
  margin-inline: auto;
  padding: 2rem 0 clamp(4rem, 8vw, 7rem);
}

.detail-breadcrumb {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.55rem;
  overflow: hidden;
  color: var(--public-muted);
  font-size: 0.78rem;
  white-space: nowrap;
}

.detail-breadcrumb a {
  color: var(--public-jade);
  text-decoration: none;
}

.detail-breadcrumb span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
}

.course-hero {
  display: grid;
  margin-top: 1rem;
  padding: clamp(1rem, 2vw, 1.5rem);
  align-items: stretch;
  grid-template-columns: minmax(19rem, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(1.5rem, 4vw, 3.5rem);
  border: 1px solid var(--public-line);
  border-radius: var(--public-radius-lg);
  background: var(--public-surface);
  box-shadow: var(--public-shadow-sm);
}

.course-hero__cover {
  min-height: 26rem;
  overflow: hidden;
  border-radius: 0.45rem;
}

.course-hero__cover :deep(.editorial-cover) {
  height: 100%;
  aspect-ratio: auto;
}

.course-hero__content {
  display: flex;
  padding: clamp(0.75rem, 3vw, 2rem) clamp(0.25rem, 2vw, 1rem)
    clamp(0.75rem, 3vw, 2rem) 0;
  justify-content: center;
  flex-direction: column;
}

.course-hero__labels {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.course-hero__labels span {
  padding: 0.38rem 0.68rem;
  border-radius: 999px;
  color: var(--public-jade);
  font-size: 0.75rem;
  font-weight: 760;
  background: color-mix(in srgb, var(--public-jade) 8%, transparent);
}

.course-hero h1 {
  margin: 1rem 0 0;
  font-family: var(--public-display-font);
  font-size: clamp(2.1rem, 5vw, 4.7rem);
  font-weight: 630;
  letter-spacing: -0.045em;
  line-height: 1.04;
  overflow-wrap: break-word;
}

.course-hero__content > p {
  margin: 1.1rem 0 0;
  color: var(--public-muted);
  line-height: 1.85;
}

.course-hero__facts {
  display: grid;
  margin: 1.8rem 0 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--public-line);
  border-bottom: 1px solid var(--public-line);
}

.course-hero__facts div {
  padding: 1rem 0.65rem;
}

.course-hero__facts div + div {
  border-left: 1px solid var(--public-line);
}

.course-hero__facts dt,
.course-hero__facts dd {
  margin: 0;
}

.course-hero__facts dt {
  color: var(--public-muted);
  font-size: 0.75rem;
}

.course-hero__facts dd {
  margin-top: 0.35rem;
  font-size: 0.88rem;
  font-weight: 760;
}

.course-hero__actions {
  display: flex;
  margin-top: 1.5rem;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.course-hero__actions a {
  display: inline-flex;
  min-height: 3rem;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.7rem 1.1rem;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 780;
  text-decoration: none;
  transition:
    background-color var(--transition-fast, 160ms ease),
    border-color var(--transition-fast, 160ms ease),
    transform var(--transition-fast, 160ms ease);
}

.course-hero__actions a:hover {
  transform: translateY(-1px);
}

.course-hero__primary {
  color: #fff;
  background: var(--public-ink);
}

.course-hero__primary:hover {
  background: var(--public-jade);
}

.course-hero__secondary {
  border: 1px solid var(--public-line);
  color: var(--public-ink);
}

.course-hero__secondary:hover {
  border-color: var(--public-ink);
}

.course-hero__notice {
  font-size: 0.75rem;
}

.course-main {
  display: grid;
  padding: clamp(4rem, 8vw, 7rem) 0;
  grid-template-columns: minmax(0, 1.3fr) minmax(18rem, 0.7fr);
  gap: 1rem;
}

.course-description,
.course-teacher {
  min-width: 0;
  padding: clamp(1.5rem, 4vw, 2.75rem);
  border: 1px solid var(--public-line);
  border-radius: var(--public-radius-lg);
  background: var(--public-surface);
}

.detail-eyebrow {
  margin: 0;
  color: var(--public-vermilion);
  font-size: 0.75rem;
  font-weight: 820;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.course-description h2 {
  margin: 0.65rem 0 0;
  font-family: var(--public-display-font);
  font-size: clamp(1.8rem, 3.5vw, 2.8rem);
  font-weight: 630;
}

.course-description > p:last-child {
  margin: 1.2rem 0 0;
  color: var(--public-muted);
  line-height: 1.95;
  white-space: pre-wrap;
}

.course-teacher {
  color: #fff;
  background: var(--public-jade);
}

.course-teacher .detail-eyebrow {
  color: var(--public-paper);
}

.course-teacher__profile {
  display: flex;
  margin-top: 1.2rem;
  align-items: center;
  gap: 0.9rem;
}

.course-teacher__avatar {
  display: grid;
  width: 4.5rem;
  height: 4.5rem;
  flex: 0 0 auto;
  overflow: hidden;
  place-items: center;
  border-radius: 1.4rem 1.4rem 1.4rem 0.4rem;
  color: var(--public-jade);
  font-family: var(--public-display-font);
  font-size: 1.5rem;
  background: var(--public-surface);
}

.course-teacher__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.course-teacher h2,
.course-teacher__profile p {
  margin: 0;
}

.course-teacher h2 {
  font-family: var(--public-display-font);
  font-size: 1.45rem;
}

.course-teacher__profile p,
.course-teacher > p:not(.detail-eyebrow) {
  color: var(--public-paper);
}

.course-teacher__profile p {
  margin-top: 0.3rem;
  font-size: 0.78rem;
}

.course-teacher > p:not(.detail-eyebrow) {
  margin: 1.2rem 0 0;
  line-height: 1.75;
}

.course-teacher > a {
  display: inline-flex;
  min-height: 2.75rem;
  margin-top: 1rem;
  align-items: center;
  gap: 0.5rem;
  color: #fff;
  font-weight: 760;
  text-decoration: none;
}

.course-teacher > a:focus-visible,
.course-next-step > a:focus-visible {
  outline-color: var(--color-focus-dark, #8cc4ff);
}

.course-next-step {
  display: flex;
  padding: clamp(2rem, 5vw, 4rem);
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  border-radius: 5rem 1.5rem 1.5rem;
  color: #fff;
  background: var(--public-ink);
}

.course-next-step .detail-eyebrow {
  color: #e9bd70;
}

.course-next-step h2 {
  margin: 0.6rem 0 0;
  font-family: var(--public-display-font);
  font-size: clamp(1.75rem, 3vw, 2.65rem);
  font-weight: 630;
}

.course-next-step p:last-child {
  max-width: 40rem;
  margin: 0.8rem 0 0;
  color: rgba(255, 255, 255, 0.84);
  line-height: 1.75;
}

.course-next-step > a {
  display: inline-flex;
  min-height: 3rem;
  align-items: center;
  gap: 0.5rem;
  flex: 0 0 auto;
  padding: 0.7rem 1.15rem;
  border-radius: 999px;
  color: var(--public-ink);
  font-size: 0.82rem;
  font-weight: 780;
  text-decoration: none;
  background: var(--public-surface);
  transition: transform var(--transition-fast, 160ms ease);
}

.course-next-step > a:hover {
  transform: translateY(-1px);
}

@media (max-width: 62rem) {
  .course-hero {
    grid-template-columns: 0.78fr 1fr;
  }

  .course-hero__facts {
    grid-template-columns: 1fr 1fr;
  }

  .course-hero__facts div:last-child {
    grid-column: 1 / -1;
    border-top: 1px solid var(--public-line);
    border-left: 0;
  }
}

@media (max-width: 48rem) {
  .course-detail-page {
    width: min(100% - 1.25rem, 80rem);
  }

  .course-hero,
  .course-main {
    grid-template-columns: 1fr;
  }

  .course-hero__cover {
    min-height: 19rem;
  }

  .course-hero__content {
    padding: 0.5rem;
  }

  .course-next-step {
    align-items: flex-start;
    flex-direction: column;
    border-radius: 3.5rem 1rem 1rem;
  }
}

@media (max-width: 28rem) {
  .course-hero__facts {
    grid-template-columns: 1fr;
  }

  .course-hero__facts div + div {
    border-top: 1px solid var(--public-line);
    border-left: 0;
  }

  .course-hero__facts div:last-child {
    grid-column: auto;
  }
}
</style>
