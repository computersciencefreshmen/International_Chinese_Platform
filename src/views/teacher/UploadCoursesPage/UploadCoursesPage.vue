<script setup>
import { ElMessage } from 'element-plus'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { createCourse, submitCourse } from '@/api/platform'
import CourseCoverUploader from '@/components/course/CourseCoverUploader.vue'

const router = useRouter()
const { locale, t } = useI18n()
const courseFormRef = ref(null)
const coverUploaderRef = ref(null)
const isSubmitting = ref(false)
const selectedCover = ref(null)
const coverStatus = ref('idle')

const form = ref({
  title: '',
  summary: '',
  description: '',
  category: '综合汉语',
  level: 'beginner',
  durationMinutes: 45,
  priceYuan: 99,
  capacity: 20
})

const rules = computed(() => ({
  title: [
    {
      required: true,
      message: t('courseCreate.messages.invalid'),
      trigger: 'blur'
    },
    { max: 160, message: t('courseCreate.messages.invalid'), trigger: 'blur' }
  ],
  summary: [
    {
      required: true,
      message: t('courseCreate.messages.invalid'),
      trigger: 'blur'
    },
    { max: 500, message: t('courseCreate.messages.invalid'), trigger: 'blur' }
  ],
  description: [
    {
      required: true,
      message: t('courseCreate.messages.invalid'),
      trigger: 'blur'
    }
  ],
  category: [
    {
      required: true,
      message: t('courseCreate.messages.invalid'),
      trigger: 'change'
    }
  ],
  level: [
    {
      required: true,
      message: t('courseCreate.messages.invalid'),
      trigger: 'change'
    }
  ],
  durationMinutes: [
    {
      required: true,
      message: t('courseCreate.messages.invalid'),
      trigger: 'change'
    }
  ],
  priceYuan: [
    {
      required: true,
      message: t('courseCreate.messages.invalid'),
      trigger: 'change'
    }
  ],
  capacity: [
    {
      required: true,
      message: t('courseCreate.messages.invalid'),
      trigger: 'change'
    }
  ]
}))

const handleCoverChange = (file) => {
  selectedCover.value = file
}

const handleCoverRestore = () => {
  selectedCover.value = null
}

const buildPayload = () => ({
  title: form.value.title.trim(),
  summary: form.value.summary.trim(),
  description: form.value.description.trim(),
  category: form.value.category,
  level: form.value.level,
  coverFileId: selectedCover.value?.id || null,
  durationMinutes: Number(form.value.durationMinutes),
  priceCents: Math.round(Number(form.value.priceYuan) * 100),
  capacity: Number(form.value.capacity)
})

const saveCourse = async (shouldSubmit) => {
  if (coverStatus.value === 'uploading') {
    ElMessage.warning(t('courseCreate.messages.coverUploading'))
    return
  }
  if (coverStatus.value === 'error') {
    ElMessage.warning(t('courseCreate.messages.coverFailed'))
    return
  }

  const isValid = await courseFormRef.value?.validate().catch(() => false)
  if (!isValid) {
    ElMessage.warning(t('courseCreate.messages.invalid'))
    return
  }

  isSubmitting.value = true
  let createdCourse = null

  try {
    createdCourse = await createCourse(buildPayload())
    coverUploaderRef.value?.markAttached(selectedCover.value)
    const result = shouldSubmit
      ? await submitCourse(createdCourse.id)
      : createdCourse

    ElMessage.success(
      shouldSubmit
        ? t('courseCreate.messages.submitted')
        : t('courseCreate.messages.saved')
    )
    await router.replace({
      path: '/teacher/courseDetails',
      query: { id: result.id }
    })
  } catch (error) {
    if (createdCourse) {
      ElMessage.warning(t('courseCreate.messages.submitPartial'))
      await router.replace({
        path: '/teacher/courseDetails',
        query: { id: createdCourse.id }
      })
      return
    }

    await coverUploaderRef.value?.discardPending()
    selectedCover.value = null

    if (!error?.messageShown) {
      const serverMsg =
        locale.value === 'zh' && error?.response?.data?.msg
          ? error.response.data.msg
          : null
      ElMessage.error(
        serverMsg ||
          (shouldSubmit
            ? t('courseCreate.messages.submitFailed')
            : t('courseCreate.messages.saveFailed'))
      )
    }
  } finally {
    isSubmitting.value = false
  }
}

// The uploader owns pending-object cleanup when this view unmounts.
</script>

<template>
  <section class="course-create">
    <header class="create-header">
      <button
        type="button"
        class="back-button"
        :aria-label="t('courseCreate.back')"
        @click="router.push('/teacher/onlineCourses')"
      >
        <span aria-hidden="true">←</span>
      </button>
      <div class="create-header__copy">
        <p class="eyebrow">{{ t('courseCreate.eyebrow') }}</p>
        <h1>{{ t('courseCreate.title') }}</h1>
        <p class="lead">{{ t('courseCreate.lead') }}</p>
      </div>
      <span class="draft-mark tabular-nums">{{ t('courseCreate.draft') }}</span>
    </header>

    <section class="create-body">
      <aside class="preview-column">
        <div class="preview-note">
          <span class="note-index tabular-nums" aria-hidden="true">01</span>
          <div>
            <h2>{{ t('courseCreate.coverTitle') }}</h2>
            <p>{{ t('courseCreate.coverBody') }}</p>
          </div>
        </div>

        <div class="cover-panel">
          <CourseCoverUploader
            ref="coverUploaderRef"
            @cover-change="handleCoverChange"
            @restore="handleCoverRestore"
            @state="coverStatus = $event"
          />
        </div>
      </aside>

      <section class="form-column">
        <div class="section-heading">
          <div class="section-heading__title">
            <span class="section-index tabular-nums" aria-hidden="true"
              >02</span
            >
            <span>{{ t('courseCreate.sectionTitle') }}</span>
          </div>
          <small>{{ t('courseCreate.requiredHint') }}</small>
        </div>

        <el-form
          ref="courseFormRef"
          :model="form"
          :rules="rules"
          label-position="top"
          size="large"
        >
          <div class="form-grid">
            <el-form-item
              class="span-two"
              :label="t('courseCreate.fields.title')"
              prop="title"
            >
              <el-input
                v-model="form.title"
                maxlength="160"
                show-word-limit
                :placeholder="t('courseCreate.placeholders.title')"
              />
            </el-form-item>

            <el-form-item
              class="span-two"
              :label="t('courseCreate.fields.summary')"
              prop="summary"
            >
              <el-input
                v-model="form.summary"
                maxlength="500"
                show-word-limit
                :placeholder="t('courseCreate.placeholders.summary')"
              />
            </el-form-item>

            <el-form-item
              :label="t('courseCreate.fields.category')"
              prop="category"
            >
              <el-select v-model="form.category" class="w-full">
                <el-option
                  :label="t('courseCreate.categories.general')"
                  value="综合汉语"
                />
                <el-option
                  :label="t('courseCreate.categories.daily')"
                  value="生活口语"
                />
                <el-option
                  :label="t('courseCreate.categories.hsk')"
                  value="HSK 备考"
                />
                <el-option
                  :label="t('courseCreate.categories.business')"
                  value="商务汉语"
                />
                <el-option
                  :label="t('courseCreate.categories.culture')"
                  value="文化口语"
                />
                <el-option
                  :label="t('courseCreate.categories.pronunciation')"
                  value="语音声调"
                />
                <el-option
                  :label="t('courseCreate.categories.youth')"
                  value="青少与考试"
                />
                <el-option
                  :label="t('courseCreate.categories.grammar')"
                  value="语法精讲"
                />
              </el-select>
            </el-form-item>

            <el-form-item :label="t('courseCreate.fields.level')" prop="level">
              <el-select v-model="form.level" class="w-full">
                <el-option
                  :label="t('courseCreate.levels.beginner')"
                  value="beginner"
                />
                <el-option
                  :label="t('courseCreate.levels.elementary')"
                  value="elementary"
                />
                <el-option
                  :label="t('courseCreate.levels.intermediate')"
                  value="intermediate"
                />
                <el-option
                  :label="t('courseCreate.levels.advanced')"
                  value="advanced"
                />
                <el-option :label="t('courseCreate.levels.all')" value="all" />
              </el-select>
            </el-form-item>

            <el-form-item
              :label="t('courseCreate.fields.duration')"
              prop="durationMinutes"
            >
              <el-input-number
                v-model="form.durationMinutes"
                :min="1"
                :max="1440"
                controls-position="right"
                class="number-input tabular-nums"
              />
            </el-form-item>

            <el-form-item
              :label="t('courseCreate.fields.price')"
              prop="priceYuan"
            >
              <el-input-number
                v-model="form.priceYuan"
                :min="0"
                :max="1000000"
                :precision="2"
                controls-position="right"
                class="number-input tabular-nums"
              />
            </el-form-item>

            <el-form-item
              :label="t('courseCreate.fields.capacity')"
              prop="capacity"
            >
              <el-input-number
                v-model="form.capacity"
                :min="1"
                :max="10000"
                controls-position="right"
                class="number-input tabular-nums"
              />
            </el-form-item>

            <div class="process-card">
              <strong>{{ t('courseCreate.processTitle') }}</strong>
              <span>{{ t('courseCreate.process') }}</span>
            </div>

            <el-form-item
              class="span-two"
              :label="t('courseCreate.fields.description')"
              prop="description"
            >
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="8"
                maxlength="30000"
                show-word-limit
                :placeholder="t('courseCreate.placeholders.description')"
              />
            </el-form-item>
          </div>
        </el-form>

        <div class="action-bar">
          <p>{{ t('courseCreate.saveHelp') }}</p>
          <div class="action-buttons">
            <el-button
              size="large"
              :disabled="isSubmitting || coverStatus === 'uploading'"
              @click="saveCourse(false)"
            >
              {{ t('courseCreate.saveDraft') }}
            </el-button>
            <el-button
              type="primary"
              size="large"
              :loading="isSubmitting"
              :disabled="coverStatus === 'uploading'"
              @click="saveCourse(true)"
            >
              {{ t('courseCreate.saveSubmit') }}
            </el-button>
          </div>
        </div>
      </section>
    </section>
  </section>
</template>

<style lang="scss" scoped>
.course-create {
  width: 100%;
  min-width: 0;
  max-width: var(--content-max);
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  color: var(--color-ink);
  font-family: var(--font-body);
  background: var(--color-paper);
  box-shadow: var(--shadow-md);
}

.create-header {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--space-5);
  padding: clamp(26px, 4vw, 42px) clamp(20px, 4vw, 48px);
  overflow: hidden;
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 84% 12%,
      rgba(184, 137, 54, 0.22),
      transparent 30%
    ),
    repeating-linear-gradient(
      140deg,
      transparent 0 26px,
      rgba(255, 253, 248, 0.025) 26px 27px
    ),
    linear-gradient(125deg, var(--color-ink), var(--color-ink-soft));
}

.create-header::after {
  position: absolute;
  right: -40px;
  bottom: -92px;
  width: 290px;
  height: 180px;
  border: 1px solid rgba(184, 137, 54, 0.28);
  border-radius: 50%;
  pointer-events: none;
  content: '';
  transform: rotate(-12deg);
}

.create-header__copy {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.back-button {
  position: relative;
  z-index: 1;
  display: grid;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 253, 248, 0.3);
  border-radius: var(--radius-pill);
  color: var(--color-surface);
  background: rgba(255, 253, 248, 0.1);
  place-items: center;
  font-size: 1.15rem;
  font-weight: 600;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.back-button:hover {
  border-color: rgba(255, 253, 248, 0.52);
  background: rgba(255, 253, 248, 0.2);
  transform: translateX(-2px);
}

.back-button:active {
  transform: scale(0.96);
}

.back-button:focus-visible {
  outline: 3px solid var(--color-focus-dark);
  outline-offset: 2px;
}

.eyebrow {
  margin: 0 0 8px;
  color: #e4c686;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.create-header h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.65rem, 3vw, 2.5rem);
  font-weight: 700;
  line-height: 1.18;
}

.create-header .lead {
  max-width: 66ch;
  margin: 10px 0 0;
  color: rgba(255, 253, 248, 0.8);
  font-size: 0.95rem;
  line-height: 1.65;
}

.draft-mark {
  position: relative;
  z-index: 1;
  padding: 7px 14px;
  border: 1px solid rgba(228, 198, 134, 0.45);
  border-radius: var(--radius-pill);
  color: #f3dfb0;
  background: rgba(15, 38, 43, 0.35);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  white-space: nowrap;
}

.create-body {
  display: grid;
  grid-template-columns: minmax(290px, 0.72fr) minmax(0, 1.28fr);
  gap: clamp(24px, 3vw, 40px);
  padding: clamp(24px, 3.2vw, 42px) clamp(20px, 4vw, 48px)
    clamp(32px, 4vw, 50px);
}

.preview-column {
  position: sticky;
  top: calc(var(--header-height, 72px) + 24px);
  min-width: 0;
  align-self: start;
  display: grid;
  gap: var(--space-4);
}

.preview-note {
  display: flex;
  gap: 14px;
  padding: 18px;
  border: 1px solid var(--color-line);
  border-left: 3px solid var(--color-jade);
  border-radius: var(--radius-md);
  background: var(--color-paper-soft);
  box-shadow: var(--shadow-xs);
}

.note-index {
  color: var(--color-cinnabar);
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 700;
  line-height: 1;
}

.preview-note h2 {
  margin: 2px 0 5px;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.3;
}

.preview-note p {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.84rem;
  line-height: 1.6;
}

.cover-panel {
  padding: 20px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-paper-soft);
  box-shadow: var(--shadow-sm);
}

.form-column {
  min-width: 0;
  padding: clamp(22px, 3vw, 34px);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-paper-soft);
  box-shadow: var(--shadow-sm);
}

.section-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-line);
}

.section-heading__title {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.section-index {
  color: var(--color-jade);
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 700;
}

.section-heading__title span:last-child {
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: clamp(1.35rem, 2.2vw, 1.75rem);
  font-weight: 700;
  line-height: 1.2;
}

.section-heading small {
  color: var(--color-ink-muted);
  font-size: 0.78rem;
  font-weight: 500;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 22px;
}

.form-grid :deep(.el-form-item__label) {
  color: var(--color-ink-soft);
  font-weight: 600;
}

.span-two {
  grid-column: span 2;
}

.number-input {
  width: 100%;
}

.process-card {
  display: flex;
  min-height: 44px;
  flex-direction: column;
  justify-content: center;
  align-self: start;
  margin-top: 30px;
  padding: 12px 16px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-sm);
  color: var(--color-ink);
  background: var(--color-jade-soft);
}

.process-card strong {
  color: var(--color-jade-hover);
  font-size: 0.8125rem;
  font-weight: 700;
}

.process-card span {
  margin-top: 3px;
  color: var(--color-ink-soft);
  font-size: 0.78rem;
  font-weight: 500;
}

.action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 14px;
  padding-top: 22px;
  border-top: 1px solid var(--color-line);
}

.action-bar p {
  max-width: 46ch;
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.84rem;
  line-height: 1.55;
}

.action-buttons {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 10px;
}

.action-buttons :deep(.el-button) {
  min-height: 44px;
}

.action-buttons :deep(.el-button + .el-button) {
  margin-left: 0;
}

@media (max-width: 1120px) {
  .create-body {
    grid-template-columns: 1fr;
  }

  .preview-column {
    position: static;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    align-items: start;
    gap: 20px;
  }
}

@media (max-width: 760px) {
  .course-create {
    border-radius: var(--radius-lg);
  }

  .create-header {
    grid-template-columns: auto minmax(0, 1fr);
    gap: 14px;
    padding: 26px 20px;
  }

  .draft-mark {
    grid-column: 2;
    justify-self: start;
  }

  .create-body {
    padding: 22px 16px 30px;
  }

  .preview-column {
    grid-template-columns: 1fr;
  }

  .form-column {
    padding: 22px 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .span-two {
    grid-column: auto;
  }

  .process-card {
    margin-top: 4px;
    margin-bottom: 14px;
  }

  .action-bar {
    align-items: stretch;
    flex-direction: column;
  }

  .action-buttons {
    flex-direction: column;
  }

  .action-buttons :deep(.el-button) {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-button {
    transition: none;
  }
}
</style>
