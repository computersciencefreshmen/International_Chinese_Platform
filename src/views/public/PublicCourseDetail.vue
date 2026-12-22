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

const CATEGORY_MAP = {
  综合汉语: 'courseCreate.categories.general',
  生活口语: 'courseCreate.categories.daily',
  'HSK 备考': 'courseCreate.categories.hsk',
  商务汉语: 'courseCreate.categories.business',
  文化口语: 'courseCreate.categories.culture',
  语音声调: 'courseCreate.categories.pronunciation',
  青少与考试: 'courseCreate.categories.youth',
  语法精讲: 'courseCreate.categories.grammar'
}

const categoryLabel = (value) =>
  CATEGORY_MAP[value] ? t(CATEGORY_MAP[value]) : value || ''

const displaySummary = computed(() => {
  if (locale.value === 'en' && course.value?.summaryEn) {
    return course.value.summaryEn
  }
  return course.value?.summary || t('public.course.summaryPending')
})

const displayDescription = computed(() => {
  if (locale.value === 'en' && course.value?.descriptionEn) {
    return course.value.descriptionEn
  }
  return (
    course.value?.description || t('public.courseDetail.descriptionPending')
  )
})

const learningOutcomes = computed(() =>
  Array.isArray(course.value?.learningOutcomes)
    ? course.value.learningOutcomes
    : []
)

const syllabusModules = computed(() =>
  Array.isArray(course.value?.syllabus) ? course.value.syllabus : []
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
            :category="categoryLabel(course.category)"
          />
        </div>
        <div class="course-hero__content">
          <div class="course-hero__labels">
            <span>{{ categoryLabel(course.category) }}</span>
            <span>{{ levelLabel }}</span>
            <span v-if="course.hskLevel" class="course-hero__hsk">{{
              course.hskLevel
            }}</span>
          </div>
          <h1 id="course-title">{{ course.title }}</h1>
          <p>{{ displaySummary }}</p>

          <dl class="course-hero__facts">
            <div>
              <dt>{{ t('public.course.duration') }}</dt>
              <dd class="tabular-nums">
                {{
                  t('public.course.minutes', {
                    count: Number(course.durationMinutes) || 0
                  })
                }}
              </dd>
            </div>
            <div>
              <dt>{{ t('public.courseDetail.suggestedCapacity') }}</dt>
              <dd class="tabular-nums">
                {{
                  t('public.courseDetail.learners', {
                    count: Number(course.capacity) || 0
                  })
                }}
              </dd>
            </div>
            <div>
              <dt>{{ t('public.course.referencePrice') }}</dt>
              <dd class="tabular-nums">{{ referencePrice }}</dd>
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
            <RouterLink
              :to="{ path: '/digital-human', query: { course: course.id } }"
              class="course-hero__digital"
            >
              {{ t('public.courseDetail.practiseDigitalHuman') }}
              <span aria-hidden="true">→</span>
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
          <p class="course-description__body">
            {{ displayDescription }}
          </p>

          <dl
            v-if="
              course.hskLevel ||
              course.textbookAlignment ||
              course.vocabTarget ||
              course.charTarget ||
              course.lessonsCount
            "
            class="course-specs"
          >
            <div v-if="course.hskLevel">
              <dt>{{ t('public.courseDetail.hskLabel') }}</dt>
              <dd>{{ course.hskLevel }}</dd>
            </div>
            <div v-if="course.textbookAlignment">
              <dt>{{ t('public.courseDetail.textbookLabel') }}</dt>
              <dd>{{ course.textbookAlignment }}</dd>
            </div>
            <div v-if="course.lessonsCount">
              <dt>{{ t('public.courseDetail.lessonsTotalLabel') }}</dt>
              <dd class="tabular-nums">
                {{
                  t('public.course.lessonsCount', {
                    count: course.lessonsCount
                  })
                }}
              </dd>
            </div>
            <div v-if="course.vocabTarget">
              <dt>{{ t('public.courseDetail.vocabTargetLabel') }}</dt>
              <dd class="tabular-nums">{{ course.vocabTarget }}</dd>
            </div>
            <div v-if="course.charTarget">
              <dt>{{ t('public.courseDetail.charTargetLabel') }}</dt>
              <dd class="tabular-nums">{{ course.charTarget }}</dd>
            </div>
          </dl>

          <div v-if="learningOutcomes.length" class="course-outcomes">
            <h3>{{ t('public.courseDetail.outcomesTitle') }}</h3>
            <ul>
              <li v-for="(outcome, idx) in learningOutcomes" :key="idx">
                {{
                  typeof outcome === 'string'
                    ? outcome
                    : locale === 'zh'
                      ? outcome.zh || outcome.en
                      : outcome.en || outcome.zh
                }}
              </li>
            </ul>
          </div>

          <div v-if="course.targetAudience" class="course-audience">
            <h3>{{ t('public.courseDetail.targetAudienceTitle') }}</h3>
            <p>{{ course.targetAudience }}</p>
          </div>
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

      <section
        v-if="syllabusModules.length"
        class="course-syllabus"
        aria-labelledby="course-syllabus-title"
      >
        <p class="detail-eyebrow">
          {{ t('public.courseDetail.syllabusEyebrow') }}
        </p>
        <h2 id="course-syllabus-title">
          {{ t('public.courseDetail.syllabusTitle') }}
        </h2>
        <div class="syllabus-grid">
          <article
            v-for="(mod, idx) in syllabusModules"
            :key="idx"
            class="syllabus-card"
          >
            <span class="syllabus-index tabular-nums">{{
              String(idx + 1).padStart(2, '0')
            }}</span>
            <h3>
              {{
                typeof mod === 'string'
                  ? mod
                  : locale === 'zh'
                    ? mod.titleZh || mod.title || mod.module
                    : mod.titleEn || mod.title || mod.module
              }}
            </h3>
            <p
              v-if="
                typeof mod === 'object' &&
                (mod.summaryZh ||
                  mod.summaryEn ||
                  mod.summary ||
                  mod.focus ||
                  mod.detail)
              "
            >
              {{
                locale === 'zh'
                  ? mod.summaryZh || mod.summary || mod.focus || mod.detail
                  : mod.summaryEn || mod.summary || mod.focus || mod.detail
              }}
            </p>
            <ul
              v-if="
                typeof mod === 'object' &&
                Array.isArray(mod.topics) &&
                mod.topics.length
              "
            >
              <li v-for="topic in mod.topics" :key="topic">{{ topic }}</li>
            </ul>
          </article>
        </div>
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
  width: min(100% - 2rem, var(--content-max));
  min-height: 70vh;
  margin-inline: auto;
  padding: 2rem 0 clamp(4rem, 8vw, 6.5rem);
}

.detail-breadcrumb {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.25rem;
  overflow: hidden;
  color: var(--color-ink-muted);
  font-size: 0.8rem;
  white-space: nowrap;
}

.detail-breadcrumb a {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  padding-inline: 6px;
  color: var(--color-jade);
  font-weight: 600;
  text-decoration: none;
  transition: color var(--transition-fast);
}

.detail-breadcrumb a:hover {
  color: var(--color-jade-hover);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.detail-breadcrumb span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
}

.course-hero {
  display: grid;
  margin-top: 0.75rem;
  padding: clamp(1rem, 2.2vw, 1.6rem);
  align-items: stretch;
  grid-template-columns: minmax(19rem, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(1.5rem, 4vw, 3.25rem);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.course-hero__cover {
  min-height: 25rem;
  overflow: hidden;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-line);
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
  padding: 0.35rem 0.75rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  color: var(--color-jade-hover);
  font-size: 0.75rem;
  font-weight: 700;
  background: var(--color-jade-soft);
}

.course-hero__hsk {
  border-color: rgba(184, 137, 54, 0.38) !important;
  color: var(--color-gold-ink) !important;
  background: var(--color-gold-soft) !important;
}

.course-hero h1 {
  margin: 1rem 0 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: clamp(2.1rem, 4.6vw, 4.25rem);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 1.06;
  overflow-wrap: break-word;
}

.course-hero__content > p {
  margin: 1.1rem 0 0;
  color: var(--color-ink-muted);
  line-height: 1.8;
}

.course-hero__facts {
  display: grid;
  margin: 1.75rem 0 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);
}

.course-hero__facts div {
  padding: 1rem 0.65rem;
}

.course-hero__facts div + div {
  border-left: 1px solid var(--color-line);
}

.course-hero__facts dt,
.course-hero__facts dd {
  margin: 0;
}

.course-hero__facts dt {
  color: var(--color-ink-subtle);
  font-size: 0.75rem;
}

.course-hero__facts dd {
  margin-top: 0.35rem;
  color: var(--color-ink);
  font-size: 0.9rem;
  font-weight: 700;
}

.course-hero__actions {
  display: flex;
  margin-top: 1.5rem;
  flex-wrap: wrap;
  gap: 0.7rem;
}

.course-hero__actions a {
  display: inline-flex;
  min-height: 3rem;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.7rem 1.25rem;
  border-radius: var(--radius-pill);
  font-size: 0.86rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.course-hero__actions a:hover {
  transform: translateY(-1px);
}

.course-hero__actions a:active {
  transform: translateY(0) scale(0.985);
}

.course-hero__primary {
  color: var(--color-surface);
  background: var(--color-jade);
  box-shadow: 0 4px 14px rgba(36, 94, 83, 0.22);
}

.course-hero__primary:hover {
  background: var(--color-jade-hover);
  box-shadow: 0 6px 18px rgba(27, 75, 66, 0.28);
}

.course-hero__secondary {
  border: 1px solid var(--color-line-strong);
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.course-hero__secondary:hover {
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
}

.course-hero__digital {
  border: 1px solid var(--color-line-jade);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
}

.course-hero__digital:hover {
  border-color: var(--color-jade);
  background: color-mix(in srgb, var(--color-jade-soft) 72%, var(--color-jade));
}

.course-hero__notice {
  margin-top: 0.85rem !important;
  color: var(--color-ink-subtle) !important;
  font-size: 0.78rem;
}

.course-main {
  display: grid;
  padding: clamp(2.5rem, 6vw, 4.5rem) 0;
  grid-template-columns: minmax(0, 1.3fr) minmax(18rem, 0.7fr);
  gap: 1.15rem;
}

.course-description,
.course-teacher {
  min-width: 0;
  padding: clamp(1.5rem, 4vw, 2.75rem);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.detail-eyebrow {
  margin: 0;
  color: var(--color-cinnabar);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.course-description h2 {
  margin: 0.65rem 0 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3.2vw, 2.6rem);
  font-weight: 600;
  letter-spacing: -0.025em;
}

.course-description__body {
  margin: 1.2rem 0 0;
  color: var(--color-ink-muted);
  line-height: 1.85;
  white-space: pre-wrap;
}

.course-specs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: 0.85rem;
  margin: 1.5rem 0 0;
  padding: 1.1rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
}

.course-specs dt {
  color: var(--color-ink-subtle);
  font-size: 0.74rem;
  font-weight: 600;
}

.course-specs dd {
  margin: 0.25rem 0 0;
  color: var(--color-ink);
  font-size: 0.88rem;
  font-weight: 700;
}

.course-outcomes,
.course-audience {
  margin-top: 1.5rem;
}

.course-outcomes h3,
.course-audience h3 {
  margin: 0 0 0.65rem;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 700;
}

.course-outcomes ul {
  display: grid;
  gap: 0.45rem;
  margin: 0;
  padding-left: 1.2rem;
  color: var(--color-ink-muted);
  line-height: 1.7;
}

.course-audience p {
  margin: 0;
  color: var(--color-ink-muted);
  line-height: 1.75;
}

.course-syllabus {
  margin-bottom: clamp(2.5rem, 6vw, 4rem);
  padding: clamp(1.5rem, 4vw, 2.5rem);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.course-syllabus h2 {
  margin: 0.6rem 0 1.5rem;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 3vw, 2.25rem);
  font-weight: 600;
}

.syllabus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 1rem;
}

.syllabus-card {
  padding: 1.2rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
}

.syllabus-index {
  display: inline-block;
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
}

.syllabus-card h3 {
  margin: 0.4rem 0 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.06rem;
  font-weight: 700;
}

.syllabus-card p {
  margin: 0.45rem 0 0;
  color: var(--color-ink-muted);
  font-size: 0.86rem;
  line-height: 1.6;
}

.syllabus-card ul {
  margin: 0.65rem 0 0;
  padding-left: 1.1rem;
  color: var(--color-ink-subtle);
  font-size: 0.82rem;
  line-height: 1.6;
}

.course-teacher {
  border-color: rgba(255, 253, 248, 0.14);
  color: var(--color-surface);
  background: linear-gradient(
    145deg,
    var(--color-jade) 0%,
    var(--color-jade-hover) 100%
  );
  box-shadow: var(--shadow-md);
}

.course-teacher .detail-eyebrow {
  color: color-mix(in srgb, var(--color-gold) 72%, var(--color-surface));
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
  border: 1px solid rgba(255, 253, 248, 0.35);
  border-radius: var(--radius-md);
  color: var(--color-jade);
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.course-teacher__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
}

.course-teacher h2,
.course-teacher__profile p {
  margin: 0;
}

.course-teacher h2 {
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 700;
}

.course-teacher__profile p,
.course-teacher > p:not(.detail-eyebrow) {
  color: rgba(255, 253, 248, 0.86);
}

.course-teacher__profile p {
  margin-top: 0.3rem;
  font-size: 0.8rem;
}

.course-teacher > p:not(.detail-eyebrow) {
  margin: 1.2rem 0 0;
  line-height: 1.75;
}

.course-teacher > a {
  display: inline-flex;
  min-height: 2.75rem;
  margin-top: 1.15rem;
  padding: 0 1rem;
  align-items: center;
  gap: 0.45rem;
  border: 1px solid rgba(255, 253, 248, 0.35);
  border-radius: var(--radius-pill);
  color: var(--color-surface);
  background: rgba(255, 253, 248, 0.1);
  font-size: 0.84rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.course-teacher > a:hover {
  border-color: rgba(255, 253, 248, 0.65);
  background: rgba(255, 253, 248, 0.18);
  transform: translateY(-1px);
}

.course-teacher > a:focus-visible,
.course-next-step > a:focus-visible {
  outline-color: var(--color-focus-dark);
}

.course-next-step {
  display: flex;
  padding: clamp(2rem, 4.5vw, 3.5rem);
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  border: 1px solid rgba(255, 253, 248, 0.1);
  border-radius: var(--radius-lg);
  color: var(--color-surface);
  background: linear-gradient(
    135deg,
    var(--color-ink) 0%,
    var(--color-ink-soft) 60%,
    var(--color-jade-hover) 100%
  );
  box-shadow: var(--shadow-md);
}

.course-next-step .detail-eyebrow {
  color: color-mix(in srgb, var(--color-gold) 74%, var(--color-surface));
}

.course-next-step h2 {
  margin: 0.6rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3vw, 2.55rem);
  font-weight: 600;
  letter-spacing: -0.025em;
}

.course-next-step p:last-child {
  max-width: 40rem;
  margin: 0.8rem 0 0;
  color: rgba(255, 253, 248, 0.84);
  line-height: 1.75;
}

.course-next-step > a {
  display: inline-flex;
  min-height: 3rem;
  align-items: center;
  gap: 0.5rem;
  flex: 0 0 auto;
  padding: 0.7rem 1.3rem;
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: 0.86rem;
  font-weight: 600;
  text-decoration: none;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.course-next-step > a:hover {
  background: var(--color-paper);
  transform: translateY(-1px);
}

@media (max-width: 62rem) {
  .course-hero {
    grid-template-columns: 0.82fr 1fr;
  }

  .course-hero__facts {
    grid-template-columns: 1fr 1fr;
  }

  .course-hero__facts div:last-child {
    grid-column: 1 / -1;
    border-top: 1px solid var(--color-line);
    border-left: 0;
  }
}

@media (max-width: 48rem) {
  .course-detail-page {
    width: min(100% - 1.25rem, var(--content-max));
  }

  .course-hero,
  .course-main {
    grid-template-columns: 1fr;
  }

  .course-hero__cover {
    min-height: 18rem;
  }

  .course-hero__content {
    padding: 0.5rem;
  }

  .course-next-step {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 28rem) {
  .course-hero__facts {
    grid-template-columns: 1fr;
  }

  .course-hero__facts div + div {
    border-top: 1px solid var(--color-line);
    border-left: 0;
  }

  .course-hero__facts div:last-child {
    grid-column: auto;
  }
}
</style>
