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
      startPractising: '开始情境练习',
      tryDigitalHuman: '体验数字人助教'
    },
    paths: {
      heading: '选择你的起点',
      practiceTitle: '试一节情境练习',
      practiceDescription: '从生活场景入手，练习一句今天就能用的中文。',
      teachersTitle: '认识中文教师',
      teachersDescription: '了解老师的授课语言和专长，找到合适的学习伙伴。',
      coursesDescription: '浏览不同主题的中文课，了解课程水平与学习重点。'
    },
    spotlight: {
      eyebrow: 'AI 数字人互动工作室',
      title: '随时开口练中文：与小雅老师实时对话',
      lead: '无需外部付费密钥即可在浏览器立即开口。支持拼音声调拆解、三声变调提示、文化注解与课程教师智能匹配。',
      badge: '在线就绪 · 支持中英双语辅导',
      personaName: '小雅老师 · 数字人中文助教',
      personaRole: 'HSK 3.0 语境教练 · 声调与口语陪练',
      sampleLine: '有的，我们有热乌龙茶和冰乌龙茶，您想喝热的还是冰的？',
      samplePinyin: 'Yǒu de, wǒmen yǒu rè wūlóngchá hé bīng wūlóngchá...',
      sampleMeaning: '您可以点选下方任一真实场景，立即进入多轮语音与文字互动。',
      launchCta: '进入数字人工作室',
      scenariosLabel: '热门互动场景',
      scenarios: {
        cafe: '茶馆点单 (HSK 1–2)',
        business: '商务谈判 (BCT / HSK 4–5)',
        hsk: 'HSKK 声调纠偏 (HSK 3–4)',
        concierge: 'AI 选课与找老师顾问'
      }
    },
    tracks: {
      eyebrow: '体系化课程路线',
      title: '覆盖 HSK 3.0 全阶段与真实应用场景',
      lead: '按语言目标直接筛选已发布课程，从零基础拼音到高阶学术与商务谈判。',
      exploreLabel: '查看路线课程',
      items: {
        hsk: {
          band: 'HSK 1–6 / 7–9',
          title: 'HSK 3.0 考级体系',
          desc: '紧扣三等九级词汇、汉字与语法大纲，稳步突破听说读写。'
        },
        business: {
          band: 'BCT · 商务职场',
          title: '商务汉语与谈判',
          desc: '聚焦会议汇报、商务邮件与跨文化协作表达。'
        },
        daily: {
          band: '生活与旅行',
          title: '生存口语与出行',
          desc: '快速掌握点餐、交通、问路与社交高频对话。'
        },
        culture: {
          band: '文化与雅言',
          title: '茶道诗词与美学',
          desc: '在茶文化、成语典故和诗词书画中深化中文语感。'
        },
        youth: {
          band: 'YCT · AP / IB',
          title: '青少与国际考试',
          desc: '结合故事教学法与海外主流学业测评备考路径。'
        }
      }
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
      startPractising: 'Start practising',
      tryDigitalHuman: 'Try Digital Human Tutor'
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
    spotlight: {
      eyebrow: 'INTERACTIVE DIGITAL HUMAN STUDIO',
      title: 'Practise speaking anytime with Teacher Xiaoya',
      lead: 'Start a multi-turn Mandarin conversation right in your browser—complete with pinyin, tone sandhi tips, cultural notes, and tailored teacher & course matches.',
      badge: 'Ready locally · Zero API key needed',
      personaName: 'Teacher Xiaoya · Digital Human Tutor',
      personaRole: 'HSK 3.0 Context Coach · Tone & Speaking Guide',
      sampleLine: '有的，我们有热乌龙茶和冰乌龙茶，您想喝热的还是冰的？',
      samplePinyin: 'Yǒu de, wǒmen yǒu rè wūlóngchá hé bīng wūlóngchá...',
      sampleMeaning:
        'Yes, we have hot and iced oolong tea. Pick a scenario below to launch a live coached session.',
      launchCta: 'Launch Digital Human Studio',
      scenariosLabel: 'Quick-launch scenarios',
      scenarios: {
        cafe: 'Tea & Café Order (HSK 1–2)',
        business: 'Business Briefing (BCT / HSK 4–5)',
        hsk: 'HSKK Tone Clinic (HSK 3–4)',
        concierge: 'AI Course & Teacher Advisor'
      }
    },
    tracks: {
      eyebrow: 'CURRICULUM TRACKS',
      title: 'Structured pathways aligned with HSK 3.0 & real life',
      lead: 'Jump straight into published courses by learning goal—from beginner pinyin to executive business Mandarin.',
      exploreLabel: 'Explore track',
      items: {
        hsk: {
          band: 'HSK 1–6 / 7–9',
          title: 'HSK 3.0 Exam Mastery',
          desc: 'Aligned with official vocabulary, character, and grammar benchmarks.'
        },
        business: {
          band: 'BCT · Workplace',
          title: 'Business Chinese',
          desc: 'Lead meetings, negotiations, executive briefings, and formal emails.'
        },
        daily: {
          band: 'Everyday Life',
          title: 'Survival Mandarin',
          desc: 'Master dining, transit, travel, and confident daily conversations.'
        },
        culture: {
          band: 'Culture & Arts',
          title: 'Tea, Idioms & Poetry',
          desc: 'Deepen fluency through Chinese tea etiquette, idioms, and aesthetics.'
        },
        youth: {
          band: 'YCT · AP / IB',
          title: 'Youth & Academic Exams',
          desc: 'TPRS storytelling for young learners plus AP/IB exam strategy.'
        }
      }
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

const spotlightScenarios = computed(() => [
  { id: 'daily-cafe', label: localT('spotlight.scenarios.cafe') },
  { id: 'business-briefing', label: localT('spotlight.scenarios.business') },
  { id: 'hsk-speaking', label: localT('spotlight.scenarios.hsk') },
  { id: 'course-concierge', label: localT('spotlight.scenarios.concierge') }
])

const curriculumTracks = computed(() => [
  { key: 'hsk', category: 'HSK 备考' },
  { key: 'business', category: '商务汉语' },
  { key: 'daily', category: '生活口语' },
  { key: 'culture', category: '文化口语' },
  { key: 'youth', category: '青少与考试' }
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
    const result = await getTeachers({ page: 1, pageSize: 6 })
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
      pageSize: 6,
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
          <RouterLink
            to="/digital-human"
            class="home-button home-button--accent"
          >
            {{ localT('hero.tryDigitalHuman') }}
            <span aria-hidden="true">↗</span>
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
    <section class="home-tracks" aria-labelledby="home-tracks-title">
      <div class="home-section-heading">
        <div>
          <p class="home-eyebrow">{{ localT('tracks.eyebrow') }}</p>
          <h2 id="home-tracks-title">{{ localT('tracks.title') }}</h2>
          <p>{{ localT('tracks.lead') }}</p>
        </div>
      </div>
      <div class="home-tracks__grid">
        <RouterLink
          v-for="track in curriculumTracks"
          :key="track.key"
          :to="{ path: '/courses', query: { category: track.category } }"
          class="home-track-card"
        >
          <span class="home-track-card__band">{{
            localT(`tracks.items.${track.key}.band`)
          }}</span>
          <h3>{{ localT(`tracks.items.${track.key}.title`) }}</h3>
          <p>{{ localT(`tracks.items.${track.key}.desc`) }}</p>
          <span class="home-track-card__cta">
            {{ localT('tracks.exploreLabel') }}
            <span aria-hidden="true">→</span>
          </span>
        </RouterLink>
      </div>
    </section>

    <section class="home-spotlight" aria-labelledby="home-spotlight-title">
      <div class="home-spotlight__shell">
        <div class="home-spotlight__copy">
          <p class="home-spotlight__eyebrow">
            {{ localT('spotlight.eyebrow') }}
          </p>
          <h2 id="home-spotlight-title">{{ localT('spotlight.title') }}</h2>
          <p class="home-spotlight__lead">{{ localT('spotlight.lead') }}</p>
          <div
            class="home-spotlight__chips"
            role="group"
            :aria-label="localT('spotlight.scenariosLabel')"
          >
            <RouterLink
              v-for="item in spotlightScenarios"
              :key="item.id"
              :to="{ path: '/digital-human', query: { scenario: item.id } }"
              class="home-spotlight__chip"
            >
              {{ item.label }}
            </RouterLink>
          </div>
          <div class="home-spotlight__actions">
            <RouterLink
              to="/digital-human"
              class="home-button home-button--spotlight"
            >
              {{ localT('spotlight.launchCta') }}
              <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </div>

        <div class="home-spotlight__preview">
          <div class="spotlight-preview__header">
            <div class="spotlight-avatar" aria-hidden="true">
              <svg viewBox="0 0 80 80" width="56" height="56">
                <circle cx="40" cy="40" r="38" fill="#e5f1ed" />
                <circle cx="40" cy="34" r="15" fill="#f7dec8" />
                <path
                  d="M24 34c0-10 7-17 16-17s16 7 16 17c-2-5-7-8-16-8s-14 3-16 8Z"
                  fill="#0f262b"
                />
                <circle cx="34.5" cy="34.5" r="1.8" fill="#0f262b" />
                <circle cx="45.5" cy="34.5" r="1.8" fill="#0f262b" />
                <path
                  d="M35.5 41c2.5 2.4 6.5 2.4 9 0"
                  fill="none"
                  stroke="#b34234"
                  stroke-width="2"
                  stroke-linecap="round"
                />
                <path d="M20 68c2-11 10-16 20-16s18 5 20 16Z" fill="#245e53" />
              </svg>
            </div>
            <div>
              <strong>{{ localT('spotlight.personaName') }}</strong>
              <small>{{ localT('spotlight.personaRole') }}</small>
            </div>
            <span class="spotlight-badge">{{ localT('spotlight.badge') }}</span>
          </div>

          <div class="spotlight-preview__bubble">
            <p class="spotlight-hanzi" lang="zh-CN">
              {{ localT('spotlight.sampleLine') }}
            </p>
            <p class="spotlight-pinyin" lang="zh-Latn">
              {{ localT('spotlight.samplePinyin') }}
            </p>
            <p class="spotlight-meaning">
              {{ localT('spotlight.sampleMeaning') }}
            </p>
          </div>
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
.home-tracks,
.home-spotlight,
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

.home-button--accent {
  border-color: rgba(184, 137, 54, 0.45);
  color: var(--color-gold-ink);
  background: var(--color-gold-soft);
  box-shadow: var(--shadow-xs);
}

.home-button--accent:hover {
  border-color: var(--color-gold);
  background: color-mix(in srgb, var(--color-gold-soft) 72%, var(--color-gold));
}

.home-button--spotlight {
  background: #fffdf8;
  color: var(--color-ink);
  box-shadow: var(--shadow-md);
}

.home-button--spotlight:hover {
  background: var(--color-paper);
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

.home-tracks {
  padding-block: clamp(2.4rem, 4vw, 3.8rem) clamp(1.2rem, 2.5vw, 2.2rem);
}

.home-tracks__grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.9rem;
}

.home-track-card {
  display: flex;
  flex-direction: column;
  padding: 1.15rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: inherit;
  text-decoration: none;
  box-shadow: var(--shadow-xs);
  transition:
    transform var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.home-track-card:hover {
  transform: translateY(-2px);
  border-color: var(--color-line-jade);
  box-shadow: var(--shadow-md);
}

.home-track-card__band {
  display: inline-block;
  align-self: flex-start;
  padding: 0.2rem 0.58rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
}

.home-track-card h3 {
  margin: 0.75rem 0 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 700;
}

.home-track-card p {
  margin: 0.45rem 0 0;
  color: var(--color-ink-muted);
  font-size: 0.84rem;
  line-height: 1.55;
}

.home-track-card__cta {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: auto;
  padding-top: 0.85rem;
  color: var(--color-jade);
  font-size: 0.8rem;
  font-weight: 700;
}

.home-spotlight {
  padding-block: clamp(1rem, 2.5vw, 2rem);
}

.home-spotlight__shell {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: clamp(1.5rem, 3.5vw, 3rem);
  align-items: center;
  padding: clamp(1.6rem, 3.5vw, 2.85rem);
  border: 1px solid rgba(255, 253, 248, 0.14);
  border-radius: var(--radius-lg);
  color: #fffdf8;
  background:
    radial-gradient(
      circle at 86% 18%,
      rgba(184, 137, 54, 0.22),
      transparent 38%
    ),
    linear-gradient(
      135deg,
      var(--color-ink) 0%,
      var(--color-ink-soft) 60%,
      var(--color-jade-hover) 100%
    );
  box-shadow: var(--shadow-md);
}

.home-spotlight__eyebrow {
  margin: 0;
  color: color-mix(in srgb, var(--color-gold) 72%, #fffdf8);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.home-spotlight__copy h2 {
  margin: 0.65rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3vw, 2.5rem);
  font-weight: 600;
  line-height: 1.18;
}

.home-spotlight__lead {
  margin: 0.85rem 0 0;
  max-width: 52ch;
  color: rgba(255, 253, 248, 0.86);
  line-height: 1.7;
}

.home-spotlight__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.25rem;
}

.home-spotlight__chip {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  padding: 0.45rem 0.9rem;
  border: 1px solid rgba(255, 253, 248, 0.28);
  border-radius: var(--radius-pill);
  color: #fffdf8;
  background: rgba(255, 253, 248, 0.08);
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.home-spotlight__chip:hover {
  border-color: rgba(228, 198, 134, 0.75);
  background: rgba(255, 253, 248, 0.16);
}

.home-spotlight__actions {
  margin-top: 1.35rem;
}

.home-spotlight__preview {
  padding: 1.35rem;
  border: 1px solid rgba(255, 253, 248, 0.18);
  border-radius: var(--radius-md);
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

.spotlight-preview__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.spotlight-avatar {
  flex: 0 0 auto;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid var(--color-line-jade);
}

.spotlight-preview__header > div:nth-child(2) {
  min-width: 0;
  flex: 1 1 10rem;
}

.spotlight-preview__header strong,
.spotlight-preview__header small {
  display: block;
}

.spotlight-preview__header strong {
  font-family: var(--font-display);
  font-size: 1rem;
  color: var(--color-ink);
}

.spotlight-preview__header small {
  margin-top: 0.15rem;
  color: var(--color-ink-muted);
  font-size: 0.76rem;
}

.spotlight-badge {
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-size: 0.72rem;
  font-weight: 700;
}

.spotlight-preview__bubble {
  margin-top: 1rem;
  padding: 1rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-paper);
}

.spotlight-hanzi {
  margin: 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 700;
  line-height: 1.55;
}

.spotlight-pinyin {
  margin: 0.35rem 0 0;
  color: var(--color-jade);
  font-size: 0.85rem;
  font-weight: 600;
}

.spotlight-meaning {
  margin: 0.45rem 0 0;
  color: var(--color-ink-muted);
  font-size: 0.82rem;
  line-height: 1.55;
}

.home-catalogue {
  padding-block: clamp(2.6rem, 4.5vw, 4.5rem);
}

.home-catalogue + .home-tracks {
  padding-block: clamp(2.4rem, 4vw, 3.8rem) clamp(1.2rem, 2.5vw, 2.2rem);
}

.home-tracks__grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.9rem;
}

.home-track-card {
  display: flex;
  flex-direction: column;
  padding: 1.15rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: inherit;
  text-decoration: none;
  box-shadow: var(--shadow-xs);
  transition:
    transform var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.home-track-card:hover {
  transform: translateY(-2px);
  border-color: var(--color-line-jade);
  box-shadow: var(--shadow-md);
}

.home-track-card__band {
  display: inline-block;
  align-self: flex-start;
  padding: 0.2rem 0.58rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
}

.home-track-card h3 {
  margin: 0.75rem 0 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 700;
}

.home-track-card p {
  margin: 0.45rem 0 0;
  color: var(--color-ink-muted);
  font-size: 0.84rem;
  line-height: 1.55;
}

.home-track-card__cta {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: auto;
  padding-top: 0.85rem;
  color: var(--color-jade);
  font-size: 0.8rem;
  font-weight: 700;
}

.home-spotlight {
  padding-block: clamp(1rem, 2.5vw, 2rem);
}

.home-spotlight__shell {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: clamp(1.5rem, 3.5vw, 3rem);
  align-items: center;
  padding: clamp(1.6rem, 3.5vw, 2.85rem);
  border: 1px solid rgba(255, 253, 248, 0.14);
  border-radius: var(--radius-lg);
  color: #fffdf8;
  background:
    radial-gradient(
      circle at 86% 18%,
      rgba(184, 137, 54, 0.22),
      transparent 38%
    ),
    linear-gradient(
      135deg,
      var(--color-ink) 0%,
      var(--color-ink-soft) 60%,
      var(--color-jade-hover) 100%
    );
  box-shadow: var(--shadow-md);
}

.home-spotlight__eyebrow {
  margin: 0;
  color: color-mix(in srgb, var(--color-gold) 72%, #fffdf8);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.home-spotlight__copy h2 {
  margin: 0.65rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3vw, 2.5rem);
  font-weight: 600;
  line-height: 1.18;
}

.home-spotlight__lead {
  margin: 0.85rem 0 0;
  max-width: 52ch;
  color: rgba(255, 253, 248, 0.86);
  line-height: 1.7;
}

.home-spotlight__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.25rem;
}

.home-spotlight__chip {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  padding: 0.45rem 0.9rem;
  border: 1px solid rgba(255, 253, 248, 0.28);
  border-radius: var(--radius-pill);
  color: #fffdf8;
  background: rgba(255, 253, 248, 0.08);
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.home-spotlight__chip:hover {
  border-color: rgba(228, 198, 134, 0.75);
  background: rgba(255, 253, 248, 0.16);
}

.home-spotlight__actions {
  margin-top: 1.35rem;
}

.home-spotlight__preview {
  padding: 1.35rem;
  border: 1px solid rgba(255, 253, 248, 0.18);
  border-radius: var(--radius-md);
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

.spotlight-preview__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.spotlight-avatar {
  flex: 0 0 auto;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid var(--color-line-jade);
}

.spotlight-preview__header > div:nth-child(2) {
  min-width: 0;
  flex: 1 1 10rem;
}

.spotlight-preview__header strong,
.spotlight-preview__header small {
  display: block;
}

.spotlight-preview__header strong {
  font-family: var(--font-display);
  font-size: 1rem;
  color: var(--color-ink);
}

.spotlight-preview__header small {
  margin-top: 0.15rem;
  color: var(--color-ink-muted);
  font-size: 0.76rem;
}

.spotlight-badge {
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-size: 0.72rem;
  font-weight: 700;
}

.spotlight-preview__bubble {
  margin-top: 1rem;
  padding: 1rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-paper);
}

.spotlight-hanzi {
  margin: 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 700;
  line-height: 1.55;
}

.spotlight-pinyin {
  margin: 0.35rem 0 0;
  color: var(--color-jade);
  font-size: 0.85rem;
  font-weight: 600;
}

.spotlight-meaning {
  margin: 0.45rem 0 0;
  color: var(--color-ink-muted);
  font-size: 0.82rem;
  line-height: 1.55;
}

.home-catalogue {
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
  .home-tracks__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .home-spotlight__shell {
    grid-template-columns: 1fr;
  }
  .home-card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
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
  .home-tracks__grid,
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
  .home-tracks,
  .home-spotlight,
  .home-catalogue,
  .home-join {
    width: calc(100% - 1.5rem);
  }
}
</style>
