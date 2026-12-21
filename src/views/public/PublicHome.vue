<script setup>
import { computed, onMounted, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { getCourses, getTeachers } from '@/api/platform'
import PublicAsyncState from '@/components/public/PublicAsyncState.vue'
import PublicCourseCard from '@/components/public/PublicCourseCard.vue'
import PublicTeacherCard from '@/components/public/PublicTeacherCard.vue'
import { usePublicMeta } from '@/components/public/usePublicMeta'

import { ChatLineRound, Collection, Reading } from '@element-plus/icons-vue'
import HomeFieldNote from './HomeFieldNote.vue'

const homeMessages = {
  zh: {
    eyebrow: '国际中文教育',
    hero: {
      zhPrefix: '和可信赖的老师一起，',
      zhStrong: '把中文学到',
      zhEm: '真实场景里。',
      lead: '从一句日常对话开始，遇见合适的中文老师，找到适合自己水平的课程。',
      startPractising: '开始情境练习'
    },
    paths: {
      heading: '选择你的起点',
      practiceTitle: '试一节情境练习',
      practiceDescription: '从生活场景入手，练习一句今天就能用的中文。',
      teachersTitle: '认识中文教师',
      teachersDescription: '了解老师的授课语言和专长，找到合适的学习伙伴。',
      coursesDescription: '浏览不同主题的中文课，了解课程水平与学习重点。'
    },
    empty: {
      teachersBody: '教师通过资质审核后，你可以在这里查看资料并预约。',
      coursesBody: '老师发布课程后，你可以在这里查看课程详情。'
    },
    join: {
      title: '加入中文学习空间',
      lead: '学生账户可以预约与提交作业，教师账户可以申请认证并开课。'
    }
  },
  en: {
    eyebrow: 'International Chinese Education',
    hero: {
      enStrong: 'Learn Chinese',
      enEm: 'for real life,',
      enLine: 'with teachers you can trust.',
      lead: 'Start with an everyday conversation. Discover the teachers and courses that fit the Chinese you want to speak.',
      startPractising: 'Start practising'
    },
    paths: {
      heading: 'Choose your starting point',
      practiceTitle: 'Try a practice lesson',
      practiceDescription:
        'Work through an everyday situation, one short exchange at a time.',
      teachersTitle: 'Meet your teacher',
      teachersDescription:
        'Compare teaching styles, spoken languages and areas of expertise.',
      coursesDescription:
        'Browse topics and compare lesson levels before choosing a course.'
    },
    empty: {
      teachersBody:
        'Teacher profiles will appear here as soon as their credentials have been reviewed.',
      coursesBody:
        'Course details will appear here when teachers publish their lessons.'
    },
    join: {
      title: 'Join the learning community',
      lead: 'Book lessons and submit assignments as a learner, or apply to teach and publish your courses.'
    }
  }
}

const router = useRouter()
const { locale, t } = useI18n()
const { t: localT } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: homeMessages
})

const isChinese = computed(() => locale.value === 'zh')
const paths = computed(() => [
  {
    to: '/practice',
    icon: ChatLineRound,
    title: localT('paths.practiceTitle'),
    description: localT('paths.practiceDescription')
  },
  {
    to: '/teachers',
    icon: Reading,
    title: localT('paths.teachersTitle'),
    description: localT('paths.teachersDescription')
  },
  {
    to: '/courses',
    icon: Collection,
    title: t('public.home.exploreCourses'),
    description: localT('paths.coursesDescription')
  }
])

const teacherResource = reactive({
  status: 'loading',
  items: [],
  total: 0
})

const courseResource = reactive({
  status: 'loading',
  items: [],
  total: 0
})

usePublicMeta('public.home.metaTitle', 'public.home.metaDescription')

const loadTeachers = async () => {
  teacherResource.status = 'loading'
  try {
    const result = await getTeachers({ page: 1, pageSize: 3 })
    teacherResource.items = result?.items ?? []
    teacherResource.total = Number(result?.pagination?.total) || 0
    teacherResource.status = teacherResource.items.length ? 'ready' : 'empty'
  } catch {
    teacherResource.items = []
    teacherResource.total = 0
    teacherResource.status = 'error'
  }
}

const loadCourses = async () => {
  courseResource.status = 'loading'
  try {
    const result = await getCourses({
      page: 1,
      pageSize: 3,
      status: 'published'
    })
    courseResource.items = result?.items ?? []
    courseResource.total = Number(result?.pagination?.total) || 0
    courseResource.status = courseResource.items.length ? 'ready' : 'empty'
  } catch {
    courseResource.items = []
    courseResource.total = 0
    courseResource.status = 'error'
  }
}

const openRegistration = (role) => {
  router.push({
    path: '/login',
    query: { mode: 'register', role }
  })
}

onMounted(() => {
  Promise.allSettled([loadTeachers(), loadCourses()])
})
</script>

<template>
  <div class="public-home">
    <section class="home-hero" aria-labelledby="home-hero-title">
      <div class="home-hero__copy">
        <p class="home-eyebrow">
          {{ localT('eyebrow') }}
        </p>
        <h1 id="home-hero-title" :aria-label="t('public.home.title')">
          <template v-if="isChinese"
            ><span>{{ localT('hero.zhPrefix') }}</span
            ><strong
              >{{ localT('hero.zhStrong')
              }}<em>{{ localT('hero.zhEm') }}</em></strong
            ></template
          >
          <template v-else
            ><strong
              >{{ localT('hero.enStrong') }}
              <em>{{ localT('hero.enEm') }}</em></strong
            ><span>{{ localT('hero.enLine') }}</span></template
          >
        </h1>
        <p class="home-hero__lead">
          {{ localT('hero.lead') }}
        </p>
        <div class="home-hero__actions">
          <RouterLink to="/practice" class="home-button home-button--primary">
            {{ localT('hero.startPractising') }}
            <span aria-hidden="true">→</span>
          </RouterLink>
          <RouterLink to="/teachers" class="home-button home-button--quiet">
            {{ t('public.home.findTeacher') }}
          </RouterLink>
        </div>
      </div>
      <HomeFieldNote />
    </section>

    <section class="home-paths" aria-labelledby="home-paths-title">
      <div class="home-paths__inner">
        <h2 id="home-paths-title">
          {{ localT('paths.heading') }}
        </h2>
        <div class="home-paths__grid">
          <RouterLink
            v-for="path in paths"
            :key="path.to"
            :to="path.to"
            class="home-path"
          >
            <component
              :is="path.icon"
              class="home-path__icon"
              aria-hidden="true"
            />
            <div>
              <h3>{{ path.title }} <span aria-hidden="true">↗</span></h3>
              <p>{{ path.description }}</p>
            </div>
          </RouterLink>
        </div>
      </div>
    </section>
    <section class="home-catalogue" aria-labelledby="home-teachers-title">
      <div class="home-section-heading home-section-heading--split">
        <div>
          <h2 id="home-teachers-title">{{ t('public.home.teachersTitle') }}</h2>
          <p>{{ t('public.home.teachersLead') }}</p>
        </div>
        <RouterLink to="/teachers">
          {{ t('public.home.viewAllTeachers') }}
          <span v-if="teacherResource.total" class="tabular-nums"
            >({{ teacherResource.total }})</span
          >
          <span aria-hidden="true">→</span>
        </RouterLink>
      </div>

      <PublicAsyncState
        v-if="teacherResource.status !== 'ready'"
        :state="teacherResource.status"
        compact
        :title="
          teacherResource.status === 'loading'
            ? t('public.common.loadingTeachers')
            : teacherResource.status === 'error'
              ? t('public.common.teacherLoadErrorTitle')
              : t('public.home.noTeachersTitle')
        "
        :description="
          teacherResource.status === 'error'
            ? t('public.common.loadErrorBody')
            : teacherResource.status === 'empty'
              ? localT('empty.teachersBody')
              : ''
        "
        :action-label="
          teacherResource.status === 'error'
            ? t('public.common.retry')
            : teacherResource.status === 'empty'
              ? t('public.home.joinAsTeacher')
              : ''
        "
        @action="
          teacherResource.status === 'error'
            ? loadTeachers()
            : openRegistration('teacher')
        "
      />
      <div v-else class="home-card-grid">
        <PublicTeacherCard
          v-for="teacher in teacherResource.items"
          :key="teacher.id"
          :teacher="teacher"
        />
      </div>
    </section>

    <section
      class="home-catalogue home-catalogue--courses"
      aria-labelledby="home-courses-title"
    >
      <div class="home-section-heading home-section-heading--split">
        <div>
          <h2 id="home-courses-title">{{ t('public.home.coursesTitle') }}</h2>
          <p>{{ t('public.home.coursesLead') }}</p>
        </div>
        <RouterLink to="/courses">
          {{ t('public.home.viewAllCourses') }}
          <span v-if="courseResource.total" class="tabular-nums"
            >({{ courseResource.total }})</span
          >
          <span aria-hidden="true">→</span>
        </RouterLink>
      </div>

      <PublicAsyncState
        v-if="courseResource.status !== 'ready'"
        :state="courseResource.status"
        compact
        :title="
          courseResource.status === 'loading'
            ? t('public.common.loadingCourses')
            : courseResource.status === 'error'
              ? t('public.common.courseLoadErrorTitle')
              : t('public.home.noCoursesTitle')
        "
        :description="
          courseResource.status === 'error'
            ? t('public.common.loadErrorBody')
            : courseResource.status === 'empty'
              ? localT('empty.coursesBody')
              : ''
        "
        :action-label="
          courseResource.status === 'error'
            ? t('public.common.retry')
            : courseResource.status === 'empty'
              ? t('public.nav.createAccount')
              : ''
        "
        @action="
          courseResource.status === 'error'
            ? loadCourses()
            : openRegistration('student')
        "
      />
      <div v-else class="home-card-grid">
        <PublicCourseCard
          v-for="course in courseResource.items"
          :key="course.id"
          :course="course"
        />
      </div>
    </section>

    <section class="home-join" aria-labelledby="home-join-title">
      <div>
        <h2 id="home-join-title">
          {{ localT('join.title') }}
        </h2>
        <p>
          {{ localT('join.lead') }}
        </p>
      </div>
      <div class="home-join__actions">
        <RouterLink
          :to="{ path: '/login', query: { mode: 'register', role: 'student' } }"
          class="home-button home-button--primary"
          >{{ t('public.home.startLearning') }}</RouterLink
        >
        <RouterLink
          :to="{ path: '/login', query: { mode: 'register', role: 'teacher' } }"
          class="home-button home-button--quiet"
          >{{ t('public.home.joinAsTeacher') }}</RouterLink
        >
      </div>
    </section>
  </div>
</template>

<style scoped>
.public-home {
  display: flow-root;
  color: var(--color-ink);
  background:
    radial-gradient(
      circle at 82% 8%,
      rgba(36, 94, 83, 0.06),
      transparent 34rem
    ),
    radial-gradient(
      circle at 12% 24%,
      rgba(184, 137, 54, 0.06),
      transparent 28rem
    ),
    var(--color-paper);
}

.home-hero,
.home-paths__inner,
.home-catalogue,
.home-join {
  width: min(calc(100% - clamp(2rem, 7vw, 7rem)), var(--content-max));
  margin-inline: auto;
}

.home-hero {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
  gap: clamp(2rem, 5vw, 4.75rem);
  padding-block: clamp(2.8rem, 5vw, 5.2rem) clamp(3.2rem, 5vw, 5.2rem);
}

.home-hero__copy {
  animation: home-fade-up 520ms var(--ease-out) both;
}

.home-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  margin: 0;
  color: var(--color-cinnabar);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.home-eyebrow::before {
  width: 1.85rem;
  height: 2px;
  border-radius: var(--radius-pill);
  background: currentColor;
  content: '';
}

.home-hero h1,
.home-paths h2,
.home-path h3,
.home-section-heading h2,
.home-join h2 {
  font-family: var(--font-display);
  font-weight: 500;
}

.home-hero h1 {
  margin: 1.35rem 0;
}

.home-hero h1 strong {
  display: block;
  font-weight: inherit;
  font-size: clamp(3.4rem, 5.6vw, 5.5rem);
  letter-spacing: -0.05em;
  line-height: 1.02;
}

.home-hero h1 em {
  display: block;
  color: var(--color-cinnabar);
  font-weight: 500;
  font-style: italic;
}

.home-hero h1 span {
  display: block;
  margin-block: 0.55rem;
  font-size: clamp(1.45rem, 2.4vw, 2.35rem);
  line-height: 1.25;
  letter-spacing: -0.025em;
}

:lang(zh) .home-hero h1 em {
  font-style: normal;
}

:lang(zh) .home-hero h1 strong {
  font-size: clamp(2.9rem, 5.2vw, 5.1rem);
  line-height: 1.18;
}

.home-hero__lead,
.home-join p,
.home-section-heading p {
  margin: 0;
  max-width: 44ch;
  color: var(--color-ink-muted);
  font-size: 1.02rem;
  line-height: 1.7;
}

.home-hero__actions,
.home-join__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem;
  margin-top: 1.75rem;
}

.home-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  min-height: 3rem;
  padding: 0.72rem 1.4rem;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.home-button:hover {
  transform: translateY(-1px);
}

.home-button:active {
  transform: translateY(0) scale(0.985);
}

.home-button--primary {
  background: var(--color-jade);
  color: var(--color-surface);
  box-shadow: 0 4px 14px rgba(36, 94, 83, 0.24);
}

.home-button--primary:hover {
  background: var(--color-jade-hover);
  box-shadow: 0 6px 20px rgba(27, 75, 66, 0.3);
}

.home-button--quiet {
  color: var(--color-ink);
  border-color: var(--color-line-strong);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.home-button--quiet:hover {
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
  background: var(--color-paper-tint);
}

.home-paths {
  border-block: 1px solid rgba(255, 253, 248, 0.1);
  color: var(--color-surface);
  background: linear-gradient(
    135deg,
    var(--color-ink) 0%,
    var(--color-ink-soft) 55%,
    var(--color-jade-hover) 100%
  );
}

.home-paths__inner {
  padding-block: 2.25rem 2.5rem;
}

.home-paths h2 {
  margin: 0 0 1.35rem;
  color: rgba(255, 253, 248, 0.94);
  font-size: clamp(1.45rem, 2.4vw, 1.95rem);
  line-height: 1.2;
}

.home-paths__grid,
.home-card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.home-path {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  padding: 0.75rem 1.5rem;
  border-radius: var(--radius-md);
  color: inherit;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.home-path:first-child {
  padding-left: 0;
}

.home-path:last-child {
  padding-right: 0;
}

.home-path + .home-path {
  border-left: 1px solid rgba(255, 253, 248, 0.16);
}

.home-path__icon {
  width: 2.5rem;
  height: 2.5rem;
  padding: 0.55rem;
  flex-shrink: 0;
  border: 1px solid rgba(184, 137, 54, 0.34);
  border-radius: var(--radius-sm);
  color: color-mix(in srgb, var(--color-gold) 72%, #fffdf8);
  background: rgba(184, 137, 54, 0.14);
  transition:
    transform var(--transition-fast),
    background-color var(--transition-fast);
}

.home-path:hover .home-path__icon {
  transform: translateY(-1px);
  background: rgba(184, 137, 54, 0.22);
}

.home-path h3 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.25;
}

.home-path h3 span {
  color: color-mix(in srgb, var(--color-gold) 72%, #fffdf8);
  font: 1rem var(--font-body);
  transition: transform var(--transition-fast);
}

.home-path:hover h3 {
  text-decoration: underline;
  text-underline-offset: 0.28em;
}

.home-path:hover h3 span {
  transform: translate(2px, -2px);
}

.home-path p {
  margin: 0.4rem 0 0;
  color: rgba(255, 253, 248, 0.8);
  font-size: 0.88rem;
  line-height: 1.6;
}

.home-catalogue {
  padding-block: clamp(2.6rem, 4.5vw, 4.5rem);
}

.home-catalogue + .home-catalogue {
  border-top: 1px solid var(--color-line);
}

.home-section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
  margin-bottom: 1.5rem;
}

.home-section-heading h2,
.home-join h2 {
  margin: 0 0 0.4rem;
  font-size: clamp(1.95rem, 3.2vw, 2.85rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.2;
}

.home-section-heading p {
  max-width: 58ch;
}

.home-section-heading > a {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: 0.4rem;
  min-height: 2.75rem;
  padding: 0 0.9rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  font-size: 0.86rem;
  color: var(--color-jade-hover);
  font-weight: 600;
  text-decoration: none;
  box-shadow: var(--shadow-xs);
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.home-section-heading > a:hover {
  border-color: var(--color-jade);
  background: var(--color-jade-soft);
  transform: translateY(-1px);
}

.home-card-grid {
  gap: 1.15rem;
}

.home-join {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  margin-block: 0 4rem;
  padding: clamp(1.75rem, 3.5vw, 3.25rem);
  border: 1px solid var(--color-line);
  border-top: 3px solid var(--color-cinnabar);
  border-radius: var(--radius-lg);
  background: linear-gradient(
    135deg,
    var(--color-surface) 0%,
    var(--color-paper-warm) 100%
  );
  box-shadow: var(--shadow-sm);
}

.home-join > div:first-child {
  max-width: 42rem;
}

.home-join p {
  max-width: 55ch;
}

.home-join__actions {
  margin: 0;
  flex-shrink: 0;
  flex-direction: column;
}

@keyframes home-fade-up {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 62rem) {
  .home-hero {
    gap: 1.8rem;
  }
  .home-path {
    padding-inline: 0.9rem;
    gap: 0.75rem;
  }
}

@media (max-width: 48rem) {
  .home-hero {
    grid-template-columns: 1fr;
    padding-block: 2.5rem;
    gap: 2rem;
  }
  .home-hero h1 strong {
    font-size: clamp(2.65rem, 10vw, 4.5rem);
  }
  .home-hero h1 {
    margin: 1rem 0;
  }
  .home-hero h1 span {
    font-size: 1.6rem;
  }
  .home-hero__lead {
    max-width: 37rem;
  }
  .home-paths__grid,
  .home-card-grid {
    grid-template-columns: 1fr;
  }
  .home-path,
  .home-path:first-child,
  .home-path:last-child {
    padding: 1rem 0;
    gap: 1rem;
    border-radius: 0;
  }
  .home-path:first-child {
    padding-top: 0.5rem;
  }
  .home-path:last-child {
    padding-bottom: 0;
  }
  .home-path + .home-path {
    border-left: 0;
    border-top: 1px solid rgba(255, 253, 248, 0.16);
  }
  .home-section-heading,
  .home-join {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.75rem;
  }
  .home-join__actions {
    width: 100%;
    flex-direction: row;
    flex-wrap: wrap;
    flex-shrink: 1;
    margin-top: 1rem;
  }
}

@media (max-width: 25rem) {
  .home-hero,
  .home-paths__inner,
  .home-catalogue,
  .home-join {
    width: calc(100% - 1.5rem);
  }
}
</style>
