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

const router = useRouter()
const { locale, t } = useI18n()

const chinese = computed(() => locale.value === 'zh')
const paths = computed(() => [
  {
    to: '/practice',
    icon: ChatLineRound,
    title: chinese.value ? '试一节情境练习' : 'Try a practice lesson',
    description: chinese.value
      ? '从生活场景入手，练习一句今天就能用的中文。'
      : 'Work through an everyday situation, one short exchange at a time.'
  },
  {
    to: '/teachers',
    icon: Reading,
    title: chinese.value ? '认识中文教师' : 'Meet your teacher',
    description: chinese.value
      ? '了解老师的授课语言和专长，找到合适的学习伙伴。'
      : 'Compare teaching styles, spoken languages and areas of expertise.'
  },
  {
    to: '/courses',
    icon: Collection,
    title: t('public.home.exploreCourses'),
    description: chinese.value
      ? '浏览不同主题的中文课，了解课程水平与学习重点。'
      : 'Browse topics and compare lesson levels before choosing a course.'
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
          {{ chinese ? '国际中文教育' : 'International Chinese Education' }}
        </p>
        <h1 id="home-hero-title" :aria-label="t('public.home.title')">
          <template v-if="chinese"
            ><span>和可信赖的老师一起，</span
            ><strong>把中文学到<em>真实场景里。</em></strong></template
          >
          <template v-else
            ><strong>Learn Chinese <em>for real life,</em></strong
            ><span>with teachers you can trust.</span></template
          >
        </h1>
        <p class="home-hero__lead">
          {{
            chinese
              ? '从一句日常对话开始，遇见合适的中文老师，找到适合自己水平的课程。'
              : 'Start with an everyday conversation. Discover the teachers and courses that fit the Chinese you want to speak.'
          }}
        </p>
        <div class="home-hero__actions">
          <RouterLink to="/practice" class="home-button home-button--primary">
            {{ chinese ? '开始情境练习' : 'Start practising' }}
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
          {{ chinese ? '选择你的起点' : 'Choose your starting point' }}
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
          <span v-if="teacherResource.total"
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
              ? chinese
                ? '教师通过资质审核后，你可以在这里查看资料并预约。'
                : 'Teacher profiles will appear here as soon as their credentials have been reviewed.'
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
          <span v-if="courseResource.total">({{ courseResource.total }})</span>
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
              ? chinese
                ? '老师发布课程后，你可以在这里查看课程详情。'
                : 'Course details will appear here when teachers publish their lessons.'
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
          {{ chinese ? '加入中文学习空间' : 'Join the learning community' }}
        </h2>
        <p>
          {{
            chinese
              ? '学生账户可以预约与提交作业，教师账户可以申请认证并开课。'
              : 'Book lessons and submit assignments as a learner, or apply to teach and publish your courses.'
          }}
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
  color: #263c30;
  background: #f8f6ed;
  --home-muted: #4e6054;
  --home-line: #d4d6c8;
  --home-accent: #ab4232;
}
.home-hero,
.home-paths__inner,
.home-catalogue,
.home-join {
  width: min(calc(100% - clamp(2.5rem, 9vw, 9rem)), 80rem);
  margin-inline: auto;
}
.home-hero {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 0.93fr) minmax(0, 1.07fr);
  gap: clamp(2rem, 5vw, 5rem);
  padding-block: clamp(2.8rem, 5vw, 5rem) clamp(3.2rem, 5vw, 5rem);
}
.home-eyebrow {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  color: var(--home-accent);
  font-size: 0.7rem;
  font-weight: 750;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.home-eyebrow::before {
  width: 1.9rem;
  height: 2px;
  background: currentColor;
  content: '';
}
.home-hero h1,
.home-paths h2,
.home-path h3,
.home-section-heading h2,
.home-join h2 {
  font-family: var(--public-display-font);
  font-weight: 500;
}
.home-hero h1 {
  margin: 1.45rem 0;
}
.home-hero h1 strong {
  display: block;
  font-weight: inherit;
  font-size: clamp(3.65rem, 5.8vw, 5.75rem);
  letter-spacing: -0.06em;
  line-height: 0.99;
}
.home-hero h1 em {
  display: block;
  color: var(--home-accent);
  font-weight: 500;
  font-style: italic;
}
.home-hero h1 span {
  display: block;
  margin-block: 0.55rem;
  font-size: clamp(1.45rem, 2.45vw, 2.4rem);
  line-height: 1.25;
  letter-spacing: -0.025em;
}
:lang(zh) .home-hero h1 em {
  font-style: normal;
}
:lang(zh) .home-hero h1 strong {
  font-size: clamp(3rem, 5.4vw, 5.35rem);
  line-height: 1.2;
}
.home-hero__lead,
.home-join p,
.home-section-heading p {
  margin: 0;
  max-width: 44ch;
  color: var(--home-muted);
  font-size: 1rem;
  line-height: 1.7;
}
.home-hero__actions,
.home-join__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1.65rem;
}
.home-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  min-height: 3rem;
  padding: 0.7rem 1.25rem;
  border: 1px solid transparent;
  border-radius: 0.35rem;
  font-size: 0.9rem;
  font-weight: 650;
  text-decoration: none;
}
.home-button--primary {
  background: #284a39;
  color: #fffdf5;
}
.home-button--primary:hover {
  background: #163c2a;
}
.home-button--quiet {
  color: #2e4435;
  border-color: #aeb7a8;
  background: #fcfbf5;
}
.home-button--quiet:hover {
  background: #efede3;
}
.home-paths {
  border-block: 1px solid #254333;
  color: #f4f3e7;
  background: #244635;
}
.home-paths__inner {
  padding-block: 1.85rem 2rem;
}
.home-paths h2 {
  margin: 0 0 1.1rem;
  font-size: clamp(1.45rem, 2.4vw, 2rem);
  line-height: 1.2;
}
.home-paths__grid,
.home-card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.home-path {
  display: flex;
  gap: 1.1rem;
  align-items: flex-start;
  padding: 0.4rem 1.5rem;
  color: inherit;
  text-decoration: none;
}
.home-path:first-child {
  padding-left: 0;
}
.home-path:last-child {
  padding-right: 0;
}
.home-path + .home-path {
  border-left: 1px solid #64816d;
}
.home-path__icon {
  width: 1.6rem;
  height: 1.6rem;
  flex-shrink: 0;
  color: #e5d7a7;
}
.home-path h3 {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  font-size: 1.25rem;
  line-height: 1.25;
}
.home-path h3 span {
  color: #dccb94;
  font: 1rem sans-serif;
}
.home-path:hover h3 {
  text-decoration: underline;
  text-underline-offset: 0.25em;
}
.home-path p {
  margin: 0.35rem 0 0;
  color: #dbe3d7;
  font-size: 0.86rem;
  line-height: 1.55;
}
.home-catalogue {
  padding-block: clamp(2.4rem, 4.5vw, 4.5rem);
}
.home-catalogue + .home-catalogue {
  border-top: 1px solid var(--home-line);
}
.home-section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
  margin-bottom: 1.35rem;
}
.home-section-heading h2,
.home-join h2 {
  margin: 0 0 0.4rem;
  font-size: clamp(2rem, 3.4vw, 3rem);
  letter-spacing: -0.035em;
  line-height: 1.2;
}
.home-section-heading p {
  max-width: 58ch;
}
.home-section-heading > a {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: 0.35rem;
  min-height: 2.75rem;
  font-size: 0.9rem;
  color: #315a44;
  font-weight: 650;
  text-underline-offset: 0.25em;
}
.home-card-grid {
  gap: 1rem;
}
.home-join {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.8rem;
  margin-block: 0 3.5rem;
  padding: clamp(1.4rem, 3.2vw, 3rem);
  border-top: 3px solid #a54932;
  background: #eceadb;
}
.public-home {
  display: flow-root;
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
@media (max-width: 62rem) {
  .home-hero {
    gap: 1.8rem;
  }
  .home-path {
    padding-inline: 0.9rem;
    gap: 0.65rem;
  }
}
@media (max-width: 48rem) {
  .home-hero {
    grid-template-columns: 1fr;
    padding-block: 2.8rem;
    gap: 2rem;
  }
  .home-hero h1 strong {
    font-size: clamp(3.5rem, 10vw, 4.8rem);
  }
  .home-hero h1 {
    margin: 1rem 0;
  }
  .home-hero h1 span {
    font-size: 1.65rem;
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
  }
  .home-path:first-child {
    padding-top: 0.5rem;
  }
  .home-path:last-child {
    padding-bottom: 0;
  }
  .home-path + .home-path {
    border-left: 0;
    border-top: 1px solid #64816d;
  }
  .home-section-heading,
  .home-join {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.5rem;
  }
  .home-join__actions {
    flex-direction: row;
    flex-shrink: 1;
    margin-top: 1rem;
  }
}
@media (max-width: 25rem) {
  .home-hero,
  .home-paths__inner,
  .home-catalogue,
  .home-join {
    width: calc(100% - 2rem);
  }
}
</style>
