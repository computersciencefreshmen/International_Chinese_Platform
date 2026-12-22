<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import {
  getAssignment,
  getCourseAssignments,
  getCourses,
  getMySubmissions,
  saveSubmission
} from '@/api/platform'

const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()
const { t: lt } = useI18n({
  useScope: 'local',
  inheritLocale: true,
  messages: {
    zh: {
      allCourses: '全部课程作业',
      allCoursesTitle: '全部课程',
      statusFilters: {
        all: '全部',
        pending: '待完成',
        submitted: '已提交',
        graded: '已批阅'
      },
      summaryLabel: '{total} 份作业 · {pending} 份待完成 · {graded} 份已批阅',
      answerReview: {
        title: '答案与讲评对比',
        yourAnswer: '你的作答',
        referenceAnswer: '参考答案',
        explanation: '题目解析',
        correct: '作答正确',
        incorrect: '建议复盘',
        referenceOnly: '参考答案对比',
        unanswered: '未作答',
        noExplanation: '教师暂未填写解析。'
      }
    },
    en: {
      allCourses: 'All course assignments',
      allCoursesTitle: 'All courses',
      statusFilters: {
        all: 'All',
        pending: 'To do',
        submitted: 'Submitted',
        graded: 'Graded'
      },
      summaryLabel: '{total} tasks · {pending} to do · {graded} graded',
      answerReview: {
        title: 'Answer & explanation review',
        yourAnswer: 'Your answer',
        referenceAnswer: 'Reference answer',
        explanation: 'Explanation',
        correct: 'Correct',
        incorrect: 'Review needed',
        referenceOnly: 'Reference comparison',
        unanswered: 'Not answered',
        noExplanation: 'No explanation added.'
      }
    }
  }
})

const ALL_COURSES = '__all__'

const courses = ref([])
const assignments = ref([])
const assignment = ref(null)
const answers = ref({})
const selectedCourseId = ref(ALL_COURSES)
const statusFilter = ref('all')
const selectedAssignmentId = ref('')
const activeQuestionId = ref('')

const isBooting = ref(true)
const isLoadingAssignments = ref(false)
const isLoadingAssignment = ref(false)
const isSaving = ref(false)
const isSubmitting = ref(false)
const pageError = ref('')
const assignmentError = ref('')

const routeValue = (value) => (Array.isArray(value) ? value[0] : value)

const getErrorMessage = (error, fallbackKey) =>
  locale.value === 'zh' && error?.response?.data?.msg
    ? error.response.data.msg
    : error?.message && locale.value === 'zh'
      ? error.message
      : t(fallbackKey)

const selectedCourse = computed(() =>
  selectedCourseId.value === ALL_COURSES
    ? { id: ALL_COURSES, title: lt('allCoursesTitle') }
    : courses.value.find((item) => item.id === selectedCourseId.value)
)

const courseTitleById = computed(
  () => new Map(courses.value.map((course) => [course.id, course.title]))
)

const assignmentSummary = computed(() => {
  const total = assignments.value.length
  const graded = assignments.value.filter(
    (item) => item.submission?.status === 'graded'
  ).length
  const submitted = assignments.value.filter(
    (item) => item.submission?.status === 'submitted'
  ).length
  const pending = total - graded - submitted
  return { total, pending, submitted, graded }
})

const filteredAssignments = computed(() => {
  if (statusFilter.value === 'all') return assignments.value
  if (statusFilter.value === 'graded') {
    return assignments.value.filter(
      (item) => item.submission?.status === 'graded'
    )
  }
  if (statusFilter.value === 'submitted') {
    return assignments.value.filter(
      (item) => item.submission?.status === 'submitted'
    )
  }
  return assignments.value.filter(
    (item) => !['submitted', 'graded'].includes(item.submission?.status)
  )
})

const activeQuestion = computed(() =>
  assignment.value?.questions?.find(
    (question) => question.id === activeQuestionId.value
  )
)

const submission = computed(() => assignment.value?.submission || null)
const isLocked = computed(() =>
  ['submitted', 'graded'].includes(submission.value?.status)
)
const canReviewAnswers = computed(
  () =>
    submission.value?.status === 'graded' ||
    assignment.value?.status === 'closed'
)

const statusMeta = computed(() => {
  const status = submission.value?.status
  if (status === 'graded') {
    return {
      label: t('homeWork.statuses.graded.label'),
      tone: 'graded',
      note: t('homeWork.statuses.graded.note')
    }
  }
  if (status === 'submitted') {
    return {
      label: t('homeWork.statuses.submitted.label'),
      tone: 'submitted',
      note: t('homeWork.statuses.submitted.note')
    }
  }
  if (status === 'draft') {
    return {
      label: t('homeWork.statuses.draft.label'),
      tone: 'draft',
      note: t('homeWork.statuses.draft.note')
    }
  }
  return {
    label: t('homeWork.statuses.new.label'),
    tone: 'new',
    note: t('homeWork.statuses.new.note')
  }
})

const isAnswered = (question) => {
  const answer = answers.value[question.id]
  if (Array.isArray(answer)) return answer.length > 0
  return typeof answer === 'string' && answer.trim().length > 0
}

const completedCount = computed(
  () => assignment.value?.questions?.filter(isAnswered).length || 0
)

const completionPercent = computed(() => {
  const total = assignment.value?.questions?.length || 0
  return total ? Math.round((completedCount.value / total) * 100) : 0
})

const dueLabel = computed(() => {
  if (!assignment.value?.dueAt) return t('homeWork.noDeadline')
  return formatDate(assignment.value.dueAt)
})

const normalizeAnswers = (questions, savedAnswers = {}) =>
  Object.fromEntries(
    questions.map((question) => {
      const saved = savedAnswers?.[question.id]
      if (question.type === 'multiple_choice') {
        return [question.id, Array.isArray(saved) ? [...saved] : []]
      }
      return [question.id, typeof saved === 'string' ? saved : '']
    })
  )

const applyAssignment = (data) => {
  assignment.value = data
  selectedAssignmentId.value = data.id
  activeQuestionId.value = data.questions?.[0]?.id || ''
  answers.value = normalizeAnswers(
    data.questions || [],
    data.submission?.answers
  )
}

const syncQuery = () => {
  void router.replace({
    query: {
      ...route.query,
      courseId:
        selectedCourseId.value && selectedCourseId.value !== ALL_COURSES
          ? selectedCourseId.value
          : undefined,
      assignmentId: selectedAssignmentId.value || undefined,
      submissionId: undefined
    }
  })
}

const loadAssignment = async (
  assignmentId,
  { sync = true, keepAllCourse = false } = {}
) => {
  if (!assignmentId) {
    assignment.value = null
    return
  }

  isLoadingAssignment.value = true
  assignmentError.value = ''
  try {
    const data = await getAssignment(assignmentId)
    applyAssignment(data)
    if (!keepAllCourse && selectedCourseId.value !== ALL_COURSES) {
      selectedCourseId.value = data.courseId || data.course?.id
    }
    if (sync) syncQuery()
  } catch (error) {
    assignment.value = null
    assignmentError.value = getErrorMessage(
      error,
      'homeWork.detailErrorFallback'
    )
  } finally {
    isLoadingAssignment.value = false
  }
}

const loadAssignments = async (
  courseId,
  { preferredAssignmentId, selectFirst = true } = {}
) => {
  if (!courseId) {
    assignments.value = []
    assignment.value = null
    return
  }

  isLoadingAssignments.value = true
  assignmentError.value = ''
  try {
    if (courseId === ALL_COURSES) {
      if (!courses.value.length) {
        assignments.value = []
        selectedAssignmentId.value = ''
        assignment.value = null
        syncQuery()
        return
      }
      const results = await Promise.allSettled(
        courses.value.map((course) => getCourseAssignments(course.id))
      )
      const fulfilled = results.filter((item) => item.status === 'fulfilled')
      if (!fulfilled.length) {
        throw new Error('Failed to load assignments')
      }
      assignments.value = results.flatMap((result, index) =>
        result.status === 'fulfilled'
          ? (result.value?.items || []).map((item) => ({
              ...item,
              courseId: item.courseId || courses.value[index].id,
              courseTitle: courses.value[index].title
            }))
          : []
      )
    } else {
      const data = await getCourseAssignments(courseId)
      assignments.value = (data?.items || []).map((item) => ({
        ...item,
        courseId: item.courseId || courseId,
        courseTitle: courseTitleById.value.get(courseId) || ''
      }))
    }

    const targetId = assignments.value.some(
      (item) => item.id === preferredAssignmentId
    )
      ? preferredAssignmentId
      : selectFirst
        ? assignments.value[0]?.id
        : ''

    if (targetId) {
      await loadAssignment(targetId, {
        keepAllCourse: courseId === ALL_COURSES
      })
    } else {
      selectedAssignmentId.value = ''
      assignment.value = null
      syncQuery()
    }
  } catch (error) {
    assignments.value = []
    assignment.value = null
    assignmentError.value = getErrorMessage(
      error,
      'homeWork.assignmentsErrorFallback'
    )
  } finally {
    isLoadingAssignments.value = false
  }
}

const loadAllCourses = async () => {
  const collected = []
  let page = 1
  let totalPages = 1

  while (page <= totalPages && page <= 20) {
    const courseData = await getCourses({ page, pageSize: 50 })
    const items = courseData?.items || []
    collected.push(...items)
    totalPages = Number(courseData?.pagination?.totalPages || 0)
    if (!items.length) break
    page += 1
  }

  return collected.filter((course) => course && course.isSimulated !== true)
}

const initialize = async () => {
  isBooting.value = true
  pageError.value = ''

  try {
    courses.value = await loadAllCourses()

    let queryAssignmentId = routeValue(route.query.assignmentId)
    const querySubmissionId = routeValue(route.query.submissionId)
    if (!queryAssignmentId && querySubmissionId) {
      queryAssignmentId = await locateAssignmentBySubmission(querySubmissionId)
    }
    if (queryAssignmentId) {
      try {
        const detail = await getAssignment(queryAssignmentId)
        selectedCourseId.value = detail.courseId || detail.course?.id
        applyAssignment(detail)
        await loadAssignments(selectedCourseId.value, {
          preferredAssignmentId: detail.id
        })
        return
      } catch {
        // 链接中的作业可能已下架，继续回退到全部课程作业列表。
      }
    }

    const queryCourseId = routeValue(route.query.courseId)
    selectedCourseId.value = courses.value.some(
      (item) => item.id === queryCourseId
    )
      ? queryCourseId
      : courses.value.length
        ? ALL_COURSES
        : ''

    await loadAssignments(selectedCourseId.value)
  } catch (error) {
    pageError.value = getErrorMessage(error, 'homeWork.bootErrorFallback')
  } finally {
    isBooting.value = false
  }
}

const goBack = () => {
  if (
    typeof window !== 'undefined' &&
    window.history.length > 1 &&
    window.history.state?.back
  ) {
    router.back()
    return
  }
  router.push({ name: 'studentHome' })
}

const handleCourseChange = async () => {
  selectedAssignmentId.value = ''
  assignment.value = null
  await loadAssignments(selectedCourseId.value)
}

const locateAssignmentBySubmission = async (submissionId) => {
  let page = 1
  let totalPages = 1

  while (page <= totalPages) {
    const result = await getMySubmissions({ page, pageSize: 100 })
    const matched = result?.items?.find((item) => item.id === submissionId)
    if (matched) return matched.assignmentId || matched.assignment?.id
    totalPages = result?.pagination?.totalPages || 0
    page += 1
  }

  return ''
}

const selectAssignment = async (item) => {
  if (item.id === selectedAssignmentId.value && assignment.value) return
  await loadAssignment(item.id, {
    keepAllCourse: selectedCourseId.value === ALL_COURSES
  })
}

const selectQuestion = (questionId) => {
  activeQuestionId.value = questionId
}

const moveQuestion = (offset) => {
  const questions = assignment.value?.questions || []
  const index = questions.findIndex(
    (question) => question.id === activeQuestionId.value
  )
  const next = questions[index + offset]
  if (next) activeQuestionId.value = next.id
}

const handleSave = async () => {
  if (!assignment.value || isLocked.value) return
  isSaving.value = true
  try {
    const saved = await saveSubmission(assignment.value.id, {
      answers: answers.value,
      action: 'save'
    })
    assignment.value = { ...assignment.value, submission: saved }
    const summary = assignments.value.find(
      (item) => item.id === assignment.value.id
    )
    if (summary) summary.submission = saved
    ElMessage.success(t('homeWork.messages.draftSaved'))
  } catch (error) {
    ElMessage.error(getErrorMessage(error, 'homeWork.messages.saveFailed'))
  } finally {
    isSaving.value = false
  }
}

const handleSubmit = async () => {
  if (!assignment.value || isLocked.value) return
  if (completedCount.value !== assignment.value.questions.length) {
    ElMessage.warning(t('homeWork.messages.completeAllWarning'))
    return
  }

  try {
    await ElMessageBox.confirm(
      t('homeWork.messages.submitConfirmBody'),
      t('homeWork.messages.submitConfirmTitle'),
      {
        confirmButtonText: t('homeWork.messages.submitConfirmButton'),
        cancelButtonText: t('homeWork.messages.submitCancelButton')
      }
    )
  } catch {
    return
  }

  isSubmitting.value = true
  try {
    const saved = await saveSubmission(assignment.value.id, {
      answers: answers.value,
      action: 'submit'
    })
    assignment.value = { ...assignment.value, submission: saved }
    const summary = assignments.value.find(
      (item) => item.id === assignment.value.id
    )
    if (summary) summary.submission = saved
    ElMessage.success(t('homeWork.messages.submitted'))
  } catch (error) {
    ElMessage.error(getErrorMessage(error, 'homeWork.messages.submitFailed'))
  } finally {
    isSubmitting.value = false
  }
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const assignmentStateLabel = (item) => {
  if (item.submission?.status === 'graded') {
    return t('homeWork.statuses.graded.label')
  }
  if (item.submission?.status === 'submitted') {
    return t('homeWork.statuses.submitted.label')
  }
  if (item.submission?.status === 'draft') {
    return t('homeWork.statuses.draft.short')
  }
  return t('homeWork.statuses.new.label')
}

const questionTypeLabel = (type) =>
  ['single_choice', 'multiple_choice', 'text'].includes(type)
    ? t(`homeWork.questionTypes.${type}`)
    : t('homeWork.questionTypes.fallback')

const formatAnswerText = (value) => {
  const separator = locale.value === 'zh' ? '、' : ', '
  if (Array.isArray(value)) {
    return value.length ? value.join(separator) : lt('answerReview.unanswered')
  }
  return typeof value === 'string' && value.trim()
    ? value
    : lt('answerReview.unanswered')
}

const objectiveOutcome = (question) => {
  if (question.type === 'text') return 'text'
  if (question.correctAnswer === undefined || question.correctAnswer === null) {
    return 'text'
  }
  const studentAnswer = answers.value[question.id]
  if (question.type === 'single_choice') {
    return studentAnswer === question.correctAnswer ? 'correct' : 'incorrect'
  }
  if (question.type === 'multiple_choice') {
    const left = Array.isArray(studentAnswer) ? [...studentAnswer].sort() : []
    const right = Array.isArray(question.correctAnswer)
      ? [...question.correctAnswer].sort()
      : []
    return left.length === right.length &&
      left.every((item, index) => item === right[index])
      ? 'correct'
      : 'incorrect'
  }
  return 'text'
}

onMounted(initialize)
</script>

<template>
  <section class="homework-desk" aria-labelledby="homework-page-title">
    <header class="desk-header">
      <button
        type="button"
        class="back-button"
        :aria-label="t('homeWork.backAria')"
        @click="goBack"
      >
        ←
      </button>
      <div class="header-copy">
        <p>{{ t('homeWork.eyebrow') }}</p>
        <h1 id="homework-page-title">{{ t('homeWork.title') }}</h1>
      </div>
      <div class="course-picker">
        <label for="homework-course">{{ t('homeWork.currentCourse') }}</label>
        <el-select
          id="homework-course"
          v-model="selectedCourseId"
          :disabled="isBooting || !courses.length"
          :placeholder="t('homeWork.selectCoursePlaceholder')"
          @change="handleCourseChange"
        >
          <el-option :label="lt('allCourses')" :value="ALL_COURSES" />
          <el-option
            v-for="item in courses"
            :key="item.id"
            :label="item.title"
            :value="item.id"
          />
        </el-select>
      </div>
    </header>

    <section v-if="isBooting" class="state-card" aria-live="polite">
      <el-skeleton animated :rows="8" />
    </section>

    <section v-else-if="pageError" class="state-card error-state" role="alert">
      <span aria-hidden="true">!</span>
      <h2>{{ t('homeWork.bootErrorTitle') }}</h2>
      <p>{{ pageError }}</p>
      <el-button type="primary" @click="initialize">{{
        t('homeWork.reload')
      }}</el-button>
    </section>

    <section v-else-if="!courses.length" class="state-card empty-state">
      <span aria-hidden="true">{{ t('homeWork.emptyCoursesMark') }}</span>
      <h2>{{ t('homeWork.emptyCoursesTitle') }}</h2>
      <p>{{ t('homeWork.emptyCoursesBody') }}</p>
      <el-button type="primary" @click="router.push({ name: 'onlineCourse' })">
        {{ t('homeWork.browseCourses') }}
      </el-button>
    </section>

    <section v-else class="desk-layout">
      <aside class="assignment-rail">
        <div class="rail-heading">
          <div>
            <p>{{ t('homeWork.railEyebrow') }}</p>
            <h2>
              {{ selectedCourse?.title || t('homeWork.railTitleFallback') }}
            </h2>
          </div>
          <span class="tabular-nums">{{ filteredAssignments.length }}</span>
        </div>

        <p v-if="assignments.length" class="rail-summary">
          {{ lt('summaryLabel', assignmentSummary) }}
        </p>

        <div
          v-if="assignments.length"
          class="rail-filters"
          role="group"
          :aria-label="t('homeWork.railEyebrow')"
        >
          <button
            v-for="key in ['all', 'pending', 'submitted', 'graded']"
            :key="key"
            type="button"
            :class="{ active: statusFilter === key }"
            :aria-pressed="statusFilter === key"
            @click="statusFilter = key"
          >
            {{ lt(`statusFilters.${key}`) }}
          </button>
        </div>

        <div
          v-if="isLoadingAssignments"
          class="rail-loading"
          aria-live="polite"
        >
          <el-skeleton animated :rows="5" />
        </div>

        <div
          v-else-if="assignmentError && !assignments.length"
          class="rail-error"
          role="alert"
        >
          <p>{{ assignmentError }}</p>
          <el-button text @click="loadAssignments(selectedCourseId)">
            {{ t('homeWork.retry') }}
          </el-button>
        </div>

        <div v-else-if="!filteredAssignments.length" class="rail-empty">
          <strong>{{ t('homeWork.railEmptyTitle') }}</strong>
          <span>{{ t('homeWork.railEmptyBody') }}</span>
        </div>

        <template v-else>
          <button
            v-for="(item, index) in filteredAssignments"
            :key="item.id"
            type="button"
            class="assignment-ticket"
            :class="{ active: item.id === selectedAssignmentId }"
            :aria-current="
              item.id === selectedAssignmentId ? 'true' : undefined
            "
            @click="selectAssignment(item)"
          >
            <span class="ticket-index">
              {{ String(index + 1).padStart(2, '0') }}
            </span>
            <span class="ticket-copy">
              <strong>{{ item.title }}</strong>
              <small
                v-if="selectedCourseId === ALL_COURSES && item.courseTitle"
              >
                {{ item.courseTitle }}
              </small>
              <small>
                {{
                  t('homeWork.questionMeta', {
                    questions: item.questionCount,
                    points: item.maxScore
                  })
                }}
              </small>
            </span>
            <span class="ticket-state" :data-status="item.submission?.status">
              {{ assignmentStateLabel(item) }}
            </span>
          </button>
        </template>
      </aside>

      <section class="workbook">
        <div
          v-if="isLoadingAssignment"
          class="workbook-loading"
          aria-live="polite"
        >
          <el-skeleton animated :rows="11" />
        </div>

        <div v-else-if="assignmentError" class="workbook-state" role="alert">
          <span aria-hidden="true">!</span>
          <h2>{{ t('homeWork.detailErrorTitle') }}</h2>
          <p>{{ assignmentError }}</p>
          <el-button
            v-if="selectedAssignmentId"
            type="primary"
            @click="loadAssignment(selectedAssignmentId)"
          >
            {{ t('homeWork.reload') }}
          </el-button>
        </div>

        <div v-else-if="!assignment" class="workbook-state">
          <span aria-hidden="true">{{ t('homeWork.noSelectionMark') }}</span>
          <h2>{{ t('homeWork.noSelectionTitle') }}</h2>
          <p>{{ t('homeWork.noSelectionBody') }}</p>
        </div>

        <template v-else>
          <header class="workbook-header">
            <div>
              <div class="meta-line">
                <span class="submission-chip" :data-tone="statusMeta.tone">
                  {{ statusMeta.label }}
                </span>
                <span>{{
                  t('homeWork.questionCount', {
                    count: assignment.questionCount
                  })
                }}</span>
                <span>{{
                  t('homeWork.maxScore', { score: assignment.maxScore })
                }}</span>
                <span>{{ t('homeWork.due', { date: dueLabel }) }}</span>
              </div>
              <h2>{{ assignment.title }}</h2>
              <p>
                {{
                  assignment.instructions || t('homeWork.defaultInstructions')
                }}
              </p>
            </div>
            <div class="progress-seal">
              <strong class="tabular-nums">{{ completionPercent }}%</strong>
              <span>{{
                t('homeWork.completedProgress', {
                  done: completedCount,
                  total: assignment.questionCount
                })
              }}</span>
            </div>
          </header>

          <section v-if="submission?.status === 'graded'" class="feedback-card">
            <div class="score-orb">
              <strong class="tabular-nums">{{ submission.score }}</strong>
              <span>/ {{ assignment.maxScore }}</span>
            </div>
            <div>
              <p>{{ t('homeWork.feedbackEyebrow') }}</p>
              <h3>{{ submission.feedback || t('homeWork.noFeedback') }}</h3>
              <small>{{
                t('homeWork.gradedAt', {
                  date: formatDate(submission.gradedAt)
                })
              }}</small>
            </div>
          </section>

          <section v-else-if="isLocked" class="locked-note">
            <span aria-hidden="true">✓</span>
            <div>
              <strong>{{ t('homeWork.lockedTitle') }}</strong>
              <p>{{ t('homeWork.lockedBody') }}</p>
            </div>
          </section>

          <section class="answer-layout">
            <nav
              class="question-map"
              :aria-label="t('homeWork.questionNavAria')"
            >
              <p>{{ t('homeWork.answerCardTitle') }}</p>
              <button
                v-for="(question, index) in assignment.questions"
                :key="question.id"
                type="button"
                :class="{
                  active: question.id === activeQuestionId,
                  answered: isAnswered(question)
                }"
                :aria-current="
                  question.id === activeQuestionId ? 'true' : undefined
                "
                :aria-label="
                  t('homeWork.questionItemAria', {
                    index: index + 1,
                    answered: isAnswered(question)
                      ? t('homeWork.questionAnsweredSuffix')
                      : ''
                  })
                "
                @click="selectQuestion(question.id)"
              >
                {{ index + 1 }}
              </button>
              <div class="map-legend">
                <span><i></i> {{ t('homeWork.legendAnswered') }}</span>
                <span><i></i> {{ t('homeWork.legendCurrent') }}</span>
              </div>
            </nav>

            <article v-if="activeQuestion" class="question-paper">
              <div class="question-heading">
                <div>
                  <span>
                    {{
                      t('homeWork.questionEyebrow', {
                        number: String(activeQuestion.position || 1).padStart(
                          2,
                          '0'
                        )
                      })
                    }}
                  </span>
                  <em>{{ questionTypeLabel(activeQuestion.type) }}</em>
                </div>
                <strong>{{
                  t('homeWork.points', { points: activeQuestion.points })
                }}</strong>
              </div>
              <h3>{{ activeQuestion.prompt }}</h3>

              <el-radio-group
                v-if="activeQuestion.type === 'single_choice'"
                v-model="answers[activeQuestion.id]"
                :disabled="isLocked"
                class="choice-list"
              >
                <el-radio
                  v-for="(option, index) in activeQuestion.options"
                  :key="option"
                  :value="option"
                  border
                >
                  <b>{{ String.fromCharCode(65 + index) }}</b>
                  {{ option }}
                </el-radio>
              </el-radio-group>

              <el-checkbox-group
                v-else-if="activeQuestion.type === 'multiple_choice'"
                v-model="answers[activeQuestion.id]"
                :disabled="isLocked"
                class="choice-list"
              >
                <el-checkbox
                  v-for="(option, index) in activeQuestion.options"
                  :key="option"
                  :value="option"
                  border
                >
                  <b>{{ String.fromCharCode(65 + index) }}</b>
                  {{ option }}
                </el-checkbox>
              </el-checkbox-group>

              <div v-else class="text-answer">
                <el-input
                  v-model="answers[activeQuestion.id]"
                  type="textarea"
                  :rows="8"
                  maxlength="10000"
                  show-word-limit
                  :disabled="isLocked"
                  :aria-label="activeQuestion.prompt"
                  :placeholder="t('homeWork.textPlaceholder')"
                />
              </div>

              <section
                v-if="canReviewAnswers"
                class="answer-review-box"
                :data-outcome="objectiveOutcome(activeQuestion)"
              >
                <div class="answer-review-header">
                  <strong>{{ lt('answerReview.title') }}</strong>
                  <span
                    class="outcome-pill"
                    :data-outcome="objectiveOutcome(activeQuestion)"
                  >
                    {{
                      objectiveOutcome(activeQuestion) === 'correct'
                        ? lt('answerReview.correct')
                        : objectiveOutcome(activeQuestion) === 'incorrect'
                          ? lt('answerReview.incorrect')
                          : lt('answerReview.referenceOnly')
                    }}
                  </span>
                </div>
                <div class="answer-review-grid">
                  <div>
                    <small>{{ lt('answerReview.yourAnswer') }}</small>
                    <p>{{ formatAnswerText(answers[activeQuestion.id]) }}</p>
                  </div>
                  <div
                    v-if="
                      activeQuestion.correctAnswer !== undefined &&
                      activeQuestion.correctAnswer !== null
                    "
                  >
                    <small>{{ lt('answerReview.referenceAnswer') }}</small>
                    <p>{{ formatAnswerText(activeQuestion.correctAnswer) }}</p>
                  </div>
                </div>
                <div v-if="activeQuestion.explanation" class="explanation-box">
                  <small>{{ lt('answerReview.explanation') }}</small>
                  <p>{{ activeQuestion.explanation }}</p>
                </div>
              </section>

              <footer class="question-actions">
                <el-button
                  :disabled="activeQuestion.position <= 1"
                  @click="moveQuestion(-1)"
                >
                  {{ t('homeWork.previousQuestion') }}
                </el-button>
                <span>{{ statusMeta.note }}</span>
                <el-button
                  :disabled="
                    activeQuestion.position >= assignment.questions.length
                  "
                  @click="moveQuestion(1)"
                >
                  {{ t('homeWork.nextQuestion') }}
                </el-button>
              </footer>
            </article>
          </section>

          <footer class="submit-bar">
            <div>
              <strong>
                {{
                  isLocked
                    ? t('homeWork.lockedSummary')
                    : t('homeWork.unlockedSummary')
                }}
              </strong>
              <span>
                {{
                  isLocked
                    ? t('homeWork.submittedAt', {
                        date: formatDate(submission.submittedAt)
                      })
                    : t('homeWork.draftHint')
                }}
              </span>
            </div>
            <div v-if="!isLocked">
              <el-button
                size="large"
                :loading="isSaving"
                :disabled="isSubmitting"
                @click="handleSave"
              >
                {{ t('homeWork.saveDraft') }}
              </el-button>
              <el-button
                type="primary"
                size="large"
                :loading="isSubmitting"
                :disabled="isSaving"
                @click="handleSubmit"
              >
                {{ t('homeWork.submitHomework') }}
              </el-button>
            </div>
          </footer>
        </template>
      </section>
    </section>
  </section>
</template>

<style lang="scss" scoped>
.homework-desk {
  --ink: var(--color-ink);
  --muted: var(--color-muted);
  min-width: 0;
  min-height: calc(100vh - 120px);
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  color: var(--ink);
  font-family: var(--font-body);
  background: var(--color-paper);
  box-shadow: var(--shadow-md);
}

.desk-header {
  display: grid;
  grid-template-columns: auto 1fr minmax(250px, 340px);
  align-items: center;
  gap: 22px;
  padding: clamp(24px, 4vw, 36px) clamp(20px, 4vw, 42px);
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 82% 14%,
      color-mix(in srgb, var(--color-gold) 24%, transparent),
      transparent 30%
    ),
    linear-gradient(118deg, var(--color-ink), var(--color-ink-soft));
}

.back-button {
  display: grid;
  width: 44px;
  height: 44px;
  border: 1px solid color-mix(in srgb, var(--color-surface) 32%, transparent);
  border-radius: 50%;
  color: var(--color-surface);
  background: color-mix(in srgb, var(--color-surface) 10%, transparent);
  place-items: center;
  font-size: 20px;
  transition:
    background var(--transition-fast),
    transform var(--transition-fast);
}
.back-button:hover {
  background: color-mix(in srgb, var(--color-surface) 20%, transparent);
  transform: translateX(-2px);
}

.header-copy p,
.rail-heading p,
.feedback-card p {
  margin: 0 0 7px;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.header-copy p {
  color: color-mix(in srgb, var(--color-paper) 72%, var(--color-gold));
}
.header-copy h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(24px, 2.8vw, 38px);
  line-height: 1.2;
}

.course-picker label {
  display: block;
  margin-bottom: 7px;
  color: color-mix(in srgb, var(--color-surface) 78%, transparent);
  font-size: 0.75rem;
  font-weight: 700;
}
.course-picker :deep(.el-select) {
  width: 100%;
}
.course-picker :deep(.el-select__wrapper) {
  min-height: 44px;
  border: 1px solid color-mix(in srgb, var(--color-surface) 26%, transparent);
  background: var(--color-paper-soft, var(--color-surface));
  box-shadow: none;
}

.state-card,
.workbook-state {
  display: flex;
  min-height: 520px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: clamp(28px, 5vw, 52px);
  text-align: center;
}
.state-card > span,
.workbook-state > span {
  display: grid;
  width: 66px;
  height: 66px;
  margin-bottom: 18px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  color: var(--color-jade);
  background: var(--color-success-soft);
  place-items: center;
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 700;
}
.error-state > span,
.workbook-state[role='alert'] > span {
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
}
.state-card h2,
.workbook-state h2 {
  margin: 0;
  font-family: var(--font-display);
}
.state-card p,
.workbook-state p {
  margin: 9px 0 22px;
  color: var(--muted);
}

.desk-layout {
  display: grid;
  grid-template-columns: 330px minmax(0, 1fr);
  min-height: 700px;
}

.assignment-rail {
  padding: 26px 20px;
  border-right: 1px solid var(--color-line);
  background: color-mix(in srgb, var(--color-paper) 75%, var(--color-surface));
}
.rail-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  margin: 0 4px 12px;
}
.rail-heading p {
  color: var(--color-cinnabar);
}
.rail-heading h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.35rem;
  line-height: 1.25;
}
.rail-heading > span {
  display: grid;
  min-width: 32px;
  height: 32px;
  border-radius: 50%;
  color: var(--color-surface);
  background: var(--color-jade);
  place-items: center;
  font-size: 0.75rem;
  font-weight: 700;
}

.rail-summary {
  margin: 0 4px 12px;
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 600;
}

.rail-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 4px 16px;
}

.rail-filters button {
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  color: var(--muted);
  background: var(--color-paper-soft, var(--color-surface));
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    background var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}

.rail-filters button.active {
  border-color: var(--color-jade);
  color: var(--color-surface);
  background: var(--color-jade);
}

.rail-filters button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.rail-loading,
.rail-error,
.rail-empty {
  padding: 22px 9px;
}
.rail-error p,
.rail-empty span {
  display: block;
  margin: 8px 0;
  color: var(--muted);
  font-size: 0.75rem;
  line-height: 1.6;
}

.assignment-ticket {
  display: grid;
  width: 100%;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  margin-bottom: 10px;
  padding: 16px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  color: var(--ink);
  text-align: left;
  background: var(--color-paper-soft, var(--color-surface));
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}
.assignment-ticket:hover,
.assignment-ticket.active {
  border-color: color-mix(in srgb, var(--color-jade) 42%, transparent);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}
.assignment-ticket.active {
  box-shadow:
    inset 4px 0 var(--color-jade),
    var(--shadow-sm);
}
.ticket-index {
  color: var(--color-jade);
  font-family: var(--font-display);
  font-size: 0.875rem;
  font-weight: 700;
}
.ticket-copy strong,
.ticket-copy small {
  display: block;
}
.ticket-copy strong {
  line-height: 1.35;
}
.ticket-copy small {
  margin-top: 5px;
  color: var(--muted);
  font-size: 0.75rem;
}
.ticket-state {
  grid-column: 2;
  justify-self: start;
  margin-top: 4px;
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  color: var(--color-ink-soft);
  background: var(--color-paper);
  font-size: 0.75rem;
  font-weight: 700;
}
.ticket-state[data-status='draft'] {
  color: var(--color-gold-ink);
  background: color-mix(in srgb, var(--color-gold) 22%, var(--color-surface));
}
.ticket-state[data-status='submitted'] {
  color: var(--color-ink);
  background: color-mix(in srgb, var(--color-paper) 70%, var(--color-gold));
}
.ticket-state[data-status='graded'] {
  color: var(--color-jade);
  background: var(--color-success-soft);
}

.workbook {
  min-width: 0;
  background: var(--color-paper-soft, var(--color-surface));
}
.workbook-loading {
  padding: 48px;
}
.workbook-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 26px;
  padding: 34px 42px 28px;
  border-bottom: 1px solid var(--color-line);
}
.meta-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px 14px;
  color: var(--muted);
  font-size: 0.75rem;
}
.submission-chip {
  padding: 5px 10px;
  border-radius: var(--radius-pill);
  color: var(--color-ink-soft);
  background: var(--color-paper);
  font-weight: 700;
}
.submission-chip[data-tone='draft'] {
  color: var(--color-gold-ink);
  background: color-mix(in srgb, var(--color-gold) 24%, var(--color-surface));
}
.submission-chip[data-tone='submitted'] {
  color: var(--color-ink);
  background: color-mix(in srgb, var(--color-paper) 75%, var(--color-gold));
}
.submission-chip[data-tone='graded'] {
  color: var(--color-jade);
  background: var(--color-success-soft);
}
.workbook-header h2 {
  margin: 13px 0 8px;
  font-family: var(--font-display);
  font-size: clamp(26px, 3vw, 38px);
}
.workbook-header p {
  max-width: 760px;
  margin: 0;
  color: var(--muted);
  line-height: 1.65;
  white-space: pre-wrap;
}
.progress-seal {
  display: grid;
  width: 104px;
  height: 104px;
  flex: 0 0 auto;
  border: 1px solid color-mix(in srgb, var(--color-jade) 34%, transparent);
  border-radius: 50%;
  background: var(--color-success-soft);
  place-content: center;
  text-align: center;
  box-shadow: inset 0 0 0 7px var(--color-surface);
}
.progress-seal strong {
  font-family: var(--font-display);
  font-size: 25px;
  color: var(--color-jade);
}
.progress-seal span {
  color: var(--color-ink-soft);
  font-size: 0.75rem;
}

.feedback-card,
.locked-note {
  display: flex;
  align-items: center;
  gap: 20px;
  margin: 26px 42px 0;
  padding: 22px 24px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
}
.feedback-card {
  color: var(--color-ink);
  background: var(--color-success-soft);
  border-color: color-mix(in srgb, var(--color-jade) 28%, transparent);
}
.score-orb {
  display: grid;
  width: 78px;
  height: 78px;
  flex: 0 0 auto;
  border: 1px solid color-mix(in srgb, var(--color-jade) 26%, transparent);
  border-radius: 50%;
  background: var(--color-surface);
  place-content: center;
  text-align: center;
}
.score-orb strong {
  font-family: var(--font-display);
  font-size: 27px;
  color: var(--color-jade);
}
.score-orb span {
  color: var(--muted);
  font-size: 0.75rem;
}
.feedback-card p {
  color: var(--color-jade);
}
.feedback-card h3 {
  margin: 0 0 6px;
  font-size: 1rem;
  line-height: 1.55;
}
.feedback-card small {
  color: var(--muted);
  font-size: 0.75rem;
}
.locked-note {
  background: var(--color-paper);
}
.locked-note > span {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  border-radius: 50%;
  color: var(--color-surface);
  background: var(--color-jade);
  place-items: center;
}
.locked-note strong,
.locked-note p {
  display: block;
  margin: 0;
}
.locked-note p {
  margin-top: 4px;
  color: var(--muted);
  font-size: 0.75rem;
}

.answer-layout {
  display: grid;
  grid-template-columns: 142px minmax(0, 1fr);
  gap: 26px;
  padding: 32px 42px 40px;
}
.question-map {
  align-self: start;
  display: grid;
  grid-template-columns: repeat(3, 44px);
  gap: 8px;
}
.question-map > p {
  grid-column: 1 / -1;
  margin: 0 0 5px;
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}
.question-map > button {
  width: 44px;
  height: 44px;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  color: var(--color-ink-soft);
  background: var(--color-surface);
  font-size: 0.8125rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    background var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}
.question-map > button:focus-visible,
.assignment-ticket:focus-visible,
.back-button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}
.question-map > button.answered {
  border-color: color-mix(in srgb, var(--color-jade) 36%, transparent);
  color: var(--color-jade);
  background: var(--color-success-soft);
}
.question-map > button.active {
  border-color: var(--color-jade);
  color: var(--color-surface);
  background: var(--color-jade);
  transform: translateY(-2px);
}
.map-legend {
  grid-column: 1 / -1;
  margin-top: 12px;
  color: var(--muted);
  font-size: 0.75rem;
  line-height: 1.9;
}
.map-legend span {
  display: block;
}
.map-legend i {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 5px;
  border-radius: 3px;
  background: var(--color-success-soft);
}
.map-legend span:last-child i {
  background: var(--color-jade);
}

.question-paper {
  min-width: 0;
  padding: 32px 36px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}
.question-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.question-heading span {
  color: var(--color-jade);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}
.question-heading em {
  margin-left: 10px;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  color: var(--color-ink-soft);
  background: var(--color-paper);
  font-size: 0.75rem;
  font-style: normal;
  font-weight: 700;
}
.question-heading > strong {
  color: var(--color-cinnabar);
  font-size: 0.8125rem;
}
.question-paper > h3 {
  margin: 22px 0 28px;
  font-family: var(--font-display);
  font-size: 24px;
  line-height: 1.55;
  white-space: pre-wrap;
}
.choice-list {
  display: grid;
  gap: 12px;
}
.choice-list :deep(.el-radio),
.choice-list :deep(.el-checkbox) {
  width: 100%;
  height: auto;
  min-height: 48px;
  margin: 0;
  padding: 11px 16px;
  border-radius: var(--radius-sm);
}
.choice-list :deep(.el-radio__label),
.choice-list :deep(.el-checkbox__label) {
  overflow: hidden;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: normal;
}
.choice-list b {
  margin-right: 8px;
  color: var(--color-jade);
  font-family: var(--font-display);
}
.text-answer :deep(.el-textarea__inner) {
  padding: 18px;
  line-height: 1.8;
  background-color: var(--color-surface);
  background-image: linear-gradient(transparent 31px, var(--color-line) 32px);
  background-size: 100% 32px;
}

.answer-review-box {
  margin-top: 24px;
  padding: 18px 20px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
}
.answer-review-box[data-outcome='correct'] {
  border-color: color-mix(in srgb, var(--color-jade) 36%, transparent);
  background: var(--color-success-soft);
}
.answer-review-box[data-outcome='incorrect'] {
  border-color: color-mix(in srgb, var(--color-cinnabar) 36%, transparent);
  background: var(--color-danger-soft);
}
.answer-review-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
.outcome-pill {
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-ink);
  background: var(--color-surface);
}
.outcome-pill[data-outcome='correct'] {
  color: var(--color-jade);
}
.outcome-pill[data-outcome='incorrect'] {
  color: var(--color-cinnabar);
}
.answer-review-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}
.answer-review-grid > div,
.explanation-box {
  padding: 12px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
.answer-review-grid small,
.explanation-box small {
  display: block;
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 700;
}
.answer-review-grid p,
.explanation-box p {
  margin: 6px 0 0;
  line-height: 1.6;
  white-space: pre-wrap;
}
.explanation-box {
  margin-top: 12px;
}

.question-actions {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 16px;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid var(--color-line);
}
.question-actions span {
  color: var(--muted);
  text-align: center;
  font-size: 0.75rem;
}

.submit-bar {
  position: sticky;
  bottom: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 18px 42px;
  border-top: 1px solid var(--color-line);
  background: color-mix(in srgb, var(--color-surface) 94%, transparent);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(14px);
}
.submit-bar strong,
.submit-bar span {
  display: block;
}
.submit-bar span {
  margin-top: 4px;
  color: var(--muted);
  font-size: 0.75rem;
}

@media (max-width: 1100px) {
  .desk-layout {
    grid-template-columns: 280px minmax(0, 1fr);
  }
  .answer-layout {
    grid-template-columns: 1fr;
  }
  .question-map {
    grid-template-columns: repeat(auto-fill, 44px);
  }
  .map-legend {
    display: none;
  }
}

@media (max-width: 760px) {
  .homework-desk {
    border-radius: var(--radius-md);
  }
  .desk-header {
    grid-template-columns: auto 1fr;
    padding: 26px 20px;
  }
  .course-picker {
    grid-column: 1 / -1;
  }
  .desk-layout {
    grid-template-columns: 1fr;
  }
  .assignment-rail {
    border-right: 0;
    border-bottom: 1px solid var(--color-line);
  }
  .workbook-header {
    padding: 28px 20px;
  }
  .progress-seal {
    width: 80px;
    height: 80px;
  }
  .feedback-card,
  .locked-note {
    margin: 20px 20px 0;
  }
  .answer-layout {
    padding: 24px 20px 30px;
  }
  .question-map {
    grid-template-columns: repeat(auto-fill, 44px);
  }
  .question-map > button {
    width: 44px;
    height: 44px;
  }
  .question-paper {
    padding: 26px 20px;
  }
  .question-actions {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .question-actions :deep(.el-button) {
    width: 100%;
    margin: 0;
  }
  .question-actions span {
    line-height: 1.5;
  }
  .submit-bar {
    align-items: stretch;
    flex-direction: column;
    padding: 16px 20px;
  }
  .submit-bar > div:last-child {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: flex-end;
  }
}

.question-actions :deep(.el-button),
.submit-bar :deep(.el-button),
.rail-error :deep(.el-button) {
  min-height: 44px;
}

@media (prefers-reduced-motion: reduce) {
  .back-button,
  .assignment-ticket,
  .rail-filters button,
  .question-map > button {
    transition: none;
  }
}
</style>
