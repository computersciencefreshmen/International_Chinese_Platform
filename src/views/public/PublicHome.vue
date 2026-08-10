<script setup>
import { onMounted, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { getCourses, getTeachers } from '@/api/platform'
import PublicAsyncState from '@/components/public/PublicAsyncState.vue'
import PublicCourseCard from '@/components/public/PublicCourseCard.vue'
import PublicTeacherCard from '@/components/public/PublicTeacherCard.vue'
import { usePublicMeta } from '@/components/public/usePublicMeta'

const router = useRouter()
const { t } = useI18n()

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
    const result = await getCourses({ page: 1, pageSize: 3 })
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
        <p class="home-eyebrow">{{ t('public.home.eyebrow') }}</p>
        <h1 id="home-hero-title">{{ t('public.home.title') }}</h1>
        <p class="home-hero__lead">{{ t('public.home.lead') }}</p>
        <div class="home-hero__actions">
          <RouterLink to="/teachers" class="home-button home-button--primary">
            {{ t('public.home.findTeacher') }} <span aria-hidden="true">→</span>
          </RouterLink>
          <RouterLink to="/courses" class="home-button home-button--quiet">
            {{ t('public.home.exploreCourses') }}
          </RouterLink>
        </div>
        <p class="home-hero__note">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M10 2.5 16 5v4.4c0 3.8-2.4 6.5-6 8.1-3.6-1.6-6-4.3-6-8.1V5l6-2.5Z"
            />
            <path d="m7.2 9.9 1.8 1.8 3.8-4" />
          </svg>
          {{ t('public.home.trustNote') }}
        </p>
      </div>

      <div class="home-hero__art" aria-hidden="true">
        <div class="home-hero__moon"></div>
        <div class="home-hero__window">
          <span></span><span></span><span></span><span></span>
        </div>
        <div class="home-hero__ink home-hero__ink--one">A</div>
        <div class="home-hero__ink home-hero__ink--two">B</div>
        <div class="home-hero__seal">Beta</div>
        <p>VOICE · FORM · MEANING</p>
      </div>
    </section>

    <section class="home-principles" aria-labelledby="home-principles-title">
      <div class="home-section-heading home-section-heading--centered">
        <p class="home-eyebrow">{{ t('public.home.stepsEyebrow') }}</p>
        <h2 id="home-principles-title">{{ t('public.home.stepsTitle') }}</h2>
        <p>{{ t('public.home.stepsLead') }}</p>
      </div>
      <ol class="home-principles__grid">
        <li>
          <span>01</span>
          <div>
            <h3>{{ t('public.home.stepOneTitle') }}</h3>
            <p>{{ t('public.home.stepOneBody') }}</p>
          </div>
        </li>
        <li>
          <span>02</span>
          <div>
            <h3>{{ t('public.home.stepTwoTitle') }}</h3>
            <p>{{ t('public.home.stepTwoBody') }}</p>
          </div>
        </li>
        <li>
          <span>03</span>
          <div>
            <h3>{{ t('public.home.stepThreeTitle') }}</h3>
            <p>{{ t('public.home.stepThreeBody') }}</p>
          </div>
        </li>
      </ol>
    </section>

    <section class="home-catalogue" aria-labelledby="home-teachers-title">
      <div class="home-section-heading home-section-heading--split">
        <div>
          <p class="home-eyebrow">{{ t('public.home.teachersEyebrow') }}</p>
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
              ? t('public.home.noTeachersBody')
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
          <p class="home-eyebrow">{{ t('public.home.coursesEyebrow') }}</p>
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
              ? t('public.home.noCoursesBody')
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

    <section class="home-values" aria-labelledby="home-values-title">
      <div class="home-values__intro">
        <p class="home-eyebrow">{{ t('public.home.valuesEyebrow') }}</p>
        <h2 id="home-values-title">{{ t('public.home.valuesTitle') }}</h2>
        <p>{{ t('public.home.valuesLead') }}</p>
      </div>
      <article>
        <span class="home-values__number">01</span>
        <h3>{{ t('public.home.studentValueTitle') }}</h3>
        <p>{{ t('public.home.studentValueBody') }}</p>
        <RouterLink to="/teachers"
          >{{ t('public.home.startLearning') }} →</RouterLink
        >
      </article>
      <article>
        <span class="home-values__number">02</span>
        <h3>{{ t('public.home.teacherValueTitle') }}</h3>
        <p>{{ t('public.home.teacherValueBody') }}</p>
        <button type="button" @click="openRegistration('teacher')">
          {{ t('public.home.joinAsTeacher') }} →
        </button>
      </article>
    </section>

    <section class="home-final-cta">
      <p class="home-eyebrow">{{ t('public.home.finalEyebrow') }}</p>
      <h2>{{ t('public.home.finalTitle') }}</h2>
      <p>{{ t('public.home.finalBody') }}</p>
      <RouterLink to="/teachers" class="home-button home-button--light">
        {{ t('public.home.findTeacher') }} <span aria-hidden="true">→</span>
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.public-home {
  overflow: hidden;
}

.home-hero,
.home-principles,
.home-catalogue,
.home-values,
.home-final-cta {
  width: min(100% - 2rem, 80rem);
  margin-inline: auto;
}

.home-hero {
  display: grid;
  min-height: min(47rem, calc(100vh - 4.75rem));
  padding: clamp(3.5rem, 8vw, 7rem) 0;
  align-items: center;
  grid-template-columns: minmax(0, 1.06fr) minmax(22rem, 0.94fr);
  gap: clamp(2.5rem, 7vw, 6rem);
}

.home-eyebrow {
  margin: 0;
  color: var(--public-vermilion);
  font-size: 0.72rem;
  font-weight: 820;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.home-hero h1,
.home-section-heading h2,
.home-values h2,
.home-values h3,
.home-final-cta h2,
.home-principles h3 {
  font-family: var(--public-display-font);
}

.home-hero h1 {
  max-width: 12ch;
  margin: 1rem 0 0;
  font-size: clamp(2.8rem, 6.2vw, 5.8rem);
  font-weight: 650;
  letter-spacing: -0.055em;
  line-height: 1.02;
}

.home-hero__lead {
  max-width: 40rem;
  margin: 1.6rem 0 0;
  color: var(--public-muted);
  font-size: clamp(1rem, 1.7vw, 1.18rem);
  line-height: 1.85;
}

.home-hero__actions {
  display: flex;
  margin-top: 2rem;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.home-button {
  display: inline-flex;
  min-height: 3.25rem;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  padding: 0.8rem 1.3rem;
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 780;
  text-decoration: none;
}

.home-button--primary {
  color: #fff;
  background: var(--public-ink);
  box-shadow: 0 0.8rem 1.8rem rgba(16, 42, 47, 0.17);
}

.home-button--quiet {
  border: 1px solid var(--public-line);
  color: var(--public-ink);
  background: rgba(255, 253, 247, 0.68);
}

.home-hero__note {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin: 1.25rem 0 0;
  color: var(--public-muted);
  font-size: 0.78rem;
}

.home-hero__note svg {
  width: 1.1rem;
  height: 1.1rem;
  fill: none;
  stroke: var(--public-jade);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}

.home-hero__art {
  position: relative;
  min-height: 33rem;
  overflow: hidden;
  border: 1px solid rgba(184, 138, 59, 0.34);
  border-radius: 10rem 10rem 1.5rem 1.5rem;
  color: rgba(255, 253, 247, 0.9);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.05), transparent 50%),
    var(--public-ink-soft);
  box-shadow: 0 2.5rem 5rem rgba(16, 42, 47, 0.17);
}

.home-hero__art::after {
  position: absolute;
  inset: 0;
  opacity: 0.18;
  background-image: repeating-linear-gradient(
    90deg,
    transparent 0 40px,
    rgba(255, 255, 255, 0.15) 41px
  );
  content: '';
}

.home-hero__moon {
  position: absolute;
  top: 12%;
  right: 14%;
  z-index: 1;
  width: 7rem;
  height: 7rem;
  border-radius: 50%;
  background: var(--public-vermilion);
  box-shadow: 0 0 0 1.5rem rgba(182, 71, 56, 0.08);
}

.home-hero__window {
  position: absolute;
  bottom: -3rem;
  left: 8%;
  z-index: 2;
  display: grid;
  width: 61%;
  height: 78%;
  overflow: hidden;
  grid-template-columns: 1fr 1fr;
  border: 2px solid rgba(255, 253, 247, 0.55);
  border-bottom: 0;
  border-radius: 10rem 10rem 0 0;
}

.home-hero__window span {
  border-right: 1px solid rgba(255, 253, 247, 0.24);
  border-bottom: 1px solid rgba(255, 253, 247, 0.24);
}

.home-hero__ink {
  position: absolute;
  z-index: 3;
  font-family: var(--public-display-font);
  font-size: 6rem;
  line-height: 1;
}

.home-hero__ink--one {
  bottom: 24%;
  left: 18%;
}

.home-hero__ink--two {
  right: 10%;
  bottom: 9%;
  color: rgba(255, 253, 247, 0.22);
  font-size: 8.5rem;
}

.home-hero__seal {
  position: absolute;
  top: 9%;
  left: 10%;
  z-index: 3;
  display: grid;
  width: 3.5rem;
  height: 3.5rem;
  place-items: center;
  border: 2px solid var(--public-vermilion);
  border-radius: 0.8rem;
  color: var(--public-vermilion);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  transform: rotate(-7deg);
}

.home-hero__art > p {
  position: absolute;
  right: 8%;
  bottom: 46%;
  z-index: 3;
  margin: 0;
  font-family: var(--public-display-font);
  letter-spacing: 0.3em;
  writing-mode: vertical-rl;
}

.home-principles,
.home-catalogue,
.home-values {
  padding: clamp(4.5rem, 8vw, 7rem) 0;
}

.home-section-heading h2,
.home-values h2,
.home-final-cta h2 {
  margin: 0.65rem 0 0;
  font-size: clamp(2rem, 4vw, 3.5rem);
  font-weight: 630;
  letter-spacing: -0.035em;
}

.home-section-heading > p,
.home-section-heading > div > p:last-child,
.home-values__intro > p:last-child,
.home-final-cta > p:not(.home-eyebrow) {
  max-width: 43rem;
  margin: 1rem 0 0;
  color: var(--public-muted);
  line-height: 1.85;
}

.home-section-heading--centered {
  text-align: center;
}

.home-section-heading--centered > p {
  margin-inline: auto;
}

.home-principles__grid {
  display: grid;
  margin: 3rem 0 0;
  padding: 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--public-line);
  list-style: none;
}

.home-principles__grid li {
  display: grid;
  padding: 2rem 1.5rem;
  grid-template-columns: auto 1fr;
  gap: 1rem;
  border-bottom: 1px solid var(--public-line);
}

.home-principles__grid li + li {
  border-left: 1px solid var(--public-line);
}

.home-principles__grid li > span {
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border: 1px solid var(--public-vermilion);
  border-radius: 0.7rem;
  color: var(--public-vermilion);
  font-family: var(--public-display-font);
  transform: rotate(-3deg);
}

.home-principles h3 {
  margin: 0;
  font-size: 1.25rem;
}

.home-principles li p {
  margin: 0.65rem 0 0;
  color: var(--public-muted);
  line-height: 1.75;
}

.home-catalogue {
  position: relative;
}

.home-catalogue::before {
  position: absolute;
  top: 0;
  right: calc(50% - 50vw);
  bottom: 0;
  left: calc(50% - 50vw);
  z-index: -1;
  background: rgba(255, 253, 247, 0.62);
  content: '';
}

.home-catalogue--courses::before {
  background: transparent;
}

.home-section-heading--split {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
}

.home-section-heading--split > a {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.4rem;
  flex: 0 0 auto;
  color: var(--public-jade);
  font-size: 0.85rem;
  font-weight: 780;
  text-decoration: none;
}

.home-card-grid {
  display: grid;
  margin-top: 2.5rem;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.home-values {
  display: grid;
  grid-template-columns: 1.2fr repeat(2, minmax(0, 0.9fr));
  gap: 1rem;
}

.home-values__intro,
.home-values article {
  min-height: 19rem;
  padding: clamp(1.5rem, 3vw, 2.5rem);
  border-radius: var(--public-radius-lg);
}

.home-values__intro {
  color: #fff;
  background: var(--public-ink);
}

.home-values__intro .home-eyebrow {
  color: #e9bd70;
}

.home-values__intro > p:last-child {
  color: rgba(255, 255, 255, 0.65);
}

.home-values article {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--public-line);
  background: var(--public-surface);
}

.home-values__number {
  color: var(--public-vermilion);
  font-family: var(--public-display-font);
  font-size: 0.85rem;
}

.home-values h3 {
  margin: auto 0 0;
  font-size: 1.55rem;
}

.home-values article p {
  margin: 0.8rem 0 0;
  color: var(--public-muted);
  line-height: 1.75;
}

.home-values article a,
.home-values article button {
  align-self: flex-start;
  min-height: 2.75rem;
  margin-top: 1.2rem;
  padding: 0.65rem 0;
  border: 0;
  color: var(--public-jade);
  font-weight: 780;
  text-decoration: none;
  background: transparent;
  cursor: pointer;
}

.home-final-cta {
  position: relative;
  margin-bottom: clamp(4rem, 8vw, 7rem);
  padding: clamp(3rem, 7vw, 5.5rem);
  overflow: hidden;
  border-radius: 7rem 1.5rem 1.5rem 1.5rem;
  color: #fff;
  background: var(--public-vermilion);
}

.home-final-cta::after {
  position: absolute;
  right: -4rem;
  bottom: -7rem;
  width: 19rem;
  height: 19rem;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 50%;
  content: '';
  box-shadow:
    0 0 0 3rem rgba(255, 255, 255, 0.04),
    0 0 0 6rem rgba(255, 255, 255, 0.03);
}

.home-final-cta .home-eyebrow {
  color: var(--public-paper);
}

.home-final-cta h2,
.home-final-cta > p,
.home-final-cta .home-button {
  position: relative;
  z-index: 1;
}

.home-final-cta > p:not(.home-eyebrow) {
  color: var(--public-paper);
}

.home-button--light {
  margin-top: 1.8rem;
  color: var(--public-ink);
  background: var(--public-surface);
}

@media (max-width: 64rem) {
  .home-hero {
    min-height: auto;
    grid-template-columns: 1fr 0.8fr;
    gap: 2rem;
  }

  .home-hero__art {
    min-height: 28rem;
  }

  .home-card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .home-card-grid > :last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }

  .home-values {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .home-values__intro {
    grid-column: 1 / -1;
    min-height: auto;
  }
}

@media (max-width: 48rem) {
  .home-hero {
    padding-top: 3.5rem;
    grid-template-columns: 1fr;
  }

  .home-hero__copy {
    position: relative;
    z-index: 2;
  }

  .home-hero__art {
    min-height: 22rem;
    border-radius: 7rem 7rem 1.5rem 1.5rem;
  }

  .home-principles__grid {
    grid-template-columns: 1fr;
  }

  .home-principles__grid li + li {
    border-left: 0;
  }

  .home-section-heading--split {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.6rem;
  }

  .home-card-grid {
    grid-template-columns: 1fr;
  }

  .home-card-grid > :last-child:nth-child(odd) {
    grid-column: auto;
  }
}

@media (max-width: 38rem) {
  .home-hero,
  .home-principles,
  .home-catalogue,
  .home-values,
  .home-final-cta {
    width: min(100% - 1.25rem, 80rem);
  }

  .home-hero h1 {
    font-size: clamp(2.55rem, 13vw, 4.2rem);
  }

  .home-values {
    grid-template-columns: 1fr;
  }

  .home-values__intro {
    grid-column: auto;
  }

  .home-final-cta {
    border-radius: 4rem 1rem 1rem;
  }
}
</style>
