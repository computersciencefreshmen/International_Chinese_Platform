<script setup>
import { ElMessage } from 'element-plus'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { createCourse, submitCourse } from '@/api/platform'
import CourseCoverUploader from '@/components/course/CourseCoverUploader.vue'

const router = useRouter()
const { t } = useI18n()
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
      ElMessage.error(
        shouldSubmit
          ? t('courseCreate.messages.submitFailed')
          : t('courseCreate.messages.saveFailed')
      )
    }
  } finally {
    isSubmitting.value = false
  }
}

// The uploader owns pending-object cleanup when this view unmounts.
</script>

<template>
  <section class="course-create mx-auto overflow-hidden rounded-[28px]">
    <header class="create-header">
      <button
        type="button"
        class="back-button"
        :aria-label="t('courseCreate.back')"
        @click="router.push('/teacher/onlineCourses')"
      >
        ←
      </button>
      <div>
        <p class="eyebrow">{{ t('courseCreate.eyebrow') }}</p>
        <h1>{{ t('courseCreate.title') }}</h1>
        <p>{{ t('courseCreate.lead') }}</p>
      </div>
      <span class="draft-mark">{{ t('courseCreate.draft') }}</span>
    </header>

    <section class="create-body">
      <aside class="preview-column">
        <div class="preview-note">
          <span class="note-index">01</span>
          <div>
            <h2>{{ t('courseCreate.coverTitle') }}</h2>
            <p>{{ t('courseCreate.coverBody') }}</p>
          </div>
        </div>

        <CourseCoverUploader
          ref="coverUploaderRef"
          @cover-change="handleCoverChange"
          @restore="handleCoverRestore"
          @state="coverStatus = $event"
        />
      </aside>

      <section class="form-column">
        <div class="section-heading">
          <span>{{ t('courseCreate.sectionTitle') }}</span>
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
                  :label="t('courseCreate.categories.culture')"
                  value="文化口语"
                />
                <el-option
                  :label="t('courseCreate.categories.grammar')"
                  value="语法精讲"
                />
                <el-option
                  :label="t('courseCreate.categories.hsk')"
                  value="HSK 备考"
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
                class="number-input"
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
                class="number-input"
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
                class="number-input"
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
  --ink: #173247;
  --muted: #657d8d;
  max-width: 1720px;
  color: var(--ink);
  background: #edf8fb;
  box-shadow: 0 28px 70px rgba(32, 87, 107, 0.15);
}

.create-header {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: start;
  gap: 22px;
  padding: 42px 48px;
  overflow: hidden;
  color: #f6fdff;
  background:
    radial-gradient(
      circle at 84% 10%,
      rgba(120, 221, 230, 0.36),
      transparent 28%
    ),
    #123f58;
}

.create-header::after {
  position: absolute;
  right: -40px;
  bottom: -92px;
  width: 290px;
  height: 180px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  content: '';
  transform: rotate(-12deg);
}

.back-button {
  display: grid;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.32);
  border-radius: 50%;
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
  place-items: center;
  font-size: 22px;
  transition:
    background 160ms ease,
    transform 160ms ease;
}

.back-button:hover {
  background: rgba(255, 255, 255, 0.18);
  transform: translateX(-2px);
}

.eyebrow {
  margin: 0 0 9px;
  color: #8cd6e4;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.18em;
}

.create-header h1 {
  margin: 0;
  font-family: 'STKaiti', 'KaiTi', serif;
  font-size: clamp(32px, 3vw, 48px);
  line-height: 1.2;
}

.create-header p:last-child {
  margin: 12px 0 0;
  color: rgba(238, 250, 255, 0.72);
}

.draft-mark {
  z-index: 1;
  padding: 7px 12px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 999px;
  color: #bcecf3;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.14em;
}

.create-body {
  display: grid;
  grid-template-columns: minmax(300px, 0.72fr) minmax(560px, 1.28fr);
  gap: 42px;
  padding: 42px 48px 52px;
}

.preview-column {
  position: sticky;
  top: 130px;
  align-self: start;
}

.cover-preview {
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 10px solid #fff;
  border-radius: 5px;
  background: #b8e3eb;
  box-shadow: 18px 22px 0 rgba(29, 96, 119, 0.1);
  transform: rotate(-1.1deg);
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px;
  text-align: center;
  background:
    repeating-linear-gradient(
      135deg,
      transparent 0 24px,
      rgba(17, 76, 98, 0.07) 24px 25px
    ),
    linear-gradient(145deg, #dff5f7, #8dcbd9);
}

.cover-placeholder small {
  margin-bottom: 24px;
  color: #397b91;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.18em;
}

.cover-placeholder strong {
  font-family: 'STKaiti', 'KaiTi', serif;
  font-size: clamp(34px, 4vw, 54px);
  line-height: 1.12;
}

.cover-placeholder span {
  margin-top: 22px;
  color: #456f80;
  font-size: 13px;
}

.preview-note {
  display: flex;
  gap: 15px;
  margin: 34px 0 22px;
  padding: 18px;
  border-left: 3px solid #2b819d;
  background: rgba(255, 255, 255, 0.64);
}

.note-index {
  color: #4f9cb3;
  font-family: Georgia, serif;
  font-size: 28px;
}

.preview-note h2 {
  margin: 2px 0 5px;
  font-size: 16px;
}
.preview-note p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
}

.cover-uploader {
  padding-left: 18px;
}

.form-column {
  padding: 30px 34px;
  border: 1px solid rgba(25, 79, 100, 0.1);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 18px 40px rgba(32, 87, 107, 0.08);
}

.section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 26px;
  padding-bottom: 18px;
  border-bottom: 1px solid rgba(35, 91, 111, 0.12);
}

.section-heading span {
  font-family: 'STKaiti', 'KaiTi', serif;
  font-size: 28px;
  font-weight: 800;
}
.section-heading small {
  color: #8395a0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2px 22px;
}

.span-two {
  grid-column: span 2;
}
.number-input {
  width: 100%;
}

.process-card {
  display: flex;
  min-height: 72px;
  flex-direction: column;
  justify-content: center;
  margin-top: 30px;
  padding: 10px 16px;
  border-radius: 12px;
  color: #2e6579;
  background: #e8f6f8;
}

.process-card strong {
  font-size: 13px;
}
.process-card span {
  margin-top: 4px;
  font-size: 12px;
}

.action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-top: 14px;
  padding-top: 24px;
  border-top: 1px solid rgba(35, 91, 111, 0.12);
}

.action-bar p {
  max-width: 430px;
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}
.action-buttons {
  display: flex;
  flex: 0 0 auto;
}

@media (max-width: 1180px) {
  .create-body {
    grid-template-columns: 1fr;
  }
  .preview-column {
    position: static;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
  }
  .cover-uploader {
    grid-column: 2;
    padding-left: 0;
  }
}

@media (max-width: 760px) {
  .create-header {
    grid-template-columns: auto 1fr;
    padding: 34px 22px;
  }
  .draft-mark {
    display: none;
  }
  .create-body {
    padding: 26px 18px 36px;
  }
  .preview-column {
    display: block;
  }
  .form-column {
    padding: 24px 18px;
  }
  .form-grid {
    grid-template-columns: 1fr;
  }
  .span-two {
    grid-column: auto;
  }
  .action-bar {
    align-items: stretch;
    flex-direction: column;
  }
  .action-buttons {
    justify-content: flex-end;
  }
}
</style>
