<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useI18n } from 'vue-i18n'

import defaultAvatar from '@/assets/student/avatar-default.svg'
import {
  deleteFile,
  getProfile,
  updateProfile,
  uploadFile
} from '@/api/platform'
import { useUserStore } from '@/stores'

const userStore = useUserStore()
const { locale, t } = useI18n()
const { t: localT } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      nativeLevel: '母语',
      verificationResetTitle: '资料已保存，教师认证已进入复审队列',
      verificationResetDescription:
        '你修改了核心资质信息（学校/机构、头衔、教学年限或资质声明），系统已通知管理员重新核验，核验期间教师身份暂时转为待审核状态。',
      verificationResetToast:
        '资料已保存；核心资质变更已触发教师认证复审，请等待管理员核验。',
      verifiedSafeHint:
        '你的教师身份已认证。仅修改头像、简介、参考价格、教学专长、教学方式或授课语言不会重置认证；变更学校/机构、头衔、教学年限或资质声明将触发管理员复审。',
      pendingGuidance:
        '你的教师身份正在审核中。请完善学校/机构、职业头衔、教学年限与资质声明并保存，管理员收到通知后将尽快核验。',
      requiresReviewBadge: '变更会触发复审'
    },
    en: {
      nativeLevel: 'Native speaker',
      verificationResetTitle:
        'Profile saved — teacher verification sent for re-review',
      verificationResetDescription:
        'Because you updated core credential fields (school, title, experience years, or qualification declarations), your verification was reset and administrators have been notified for re-review.',
      verificationResetToast:
        'Profile saved. Core credential changes triggered a teacher verification re-review.',
      verifiedSafeHint:
        'Your teacher identity is verified. Updating your portrait, bio, reference rate, specialities, teaching approach, or languages keeps verification intact; changing school, title, years of teaching, or qualification declarations triggers re-review.',
      pendingGuidance:
        'Your teacher identity is awaiting review. Complete your institution, title, years of teaching, and qualification declarations so an administrator can verify your profile.',
      requiresReviewBadge: 'Triggers re-review'
    }
  }
})
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const fileInput = ref(null)
const pendingAvatar = ref(null)
const previewUrl = ref('')
const teacherVerifiedAt = ref(null)
const verificationResetNotice = ref(false)

const form = reactive({
  displayName: '',
  email: '',
  avatarUrl: '',
  country: '',
  region: '',
  age: null,
  chineseLevel: null,
  bio: '',
  teacherProfile: {
    school: '',
    title: '',
    experienceYears: 0,
    hourlyRateYuan: 0,
    specialties: '',
    certificates: '',
    teachingStyle: '',
    languages: ''
  }
})

const isStudent = computed(() => userStore.role === 'student')
const isTeacher = computed(() => userStore.role === 'teacher')
const avatar = computed(
  () => previewUrl.value || form.avatarUrl || defaultAvatar
)

function normalizeChineseLevel(value) {
  if (value === null || value === undefined) return null
  const raw = String(value).trim()
  if (!raw) return null
  if (/^(母语|native)$/i.test(raw)) return 'native'
  if (/^(beginner|入门)$/i.test(raw)) return 'beginner'
  const hskMatch = raw.match(/^hsk\s*([1-6])$/i)
  if (hskMatch) return `HSK${hskMatch[1]}`
  if (
    [
      'beginner',
      'HSK1',
      'HSK2',
      'HSK3',
      'HSK4',
      'HSK5',
      'HSK6',
      'native'
    ].includes(raw)
  ) {
    return raw
  }
  return null
}

function joinTags(values) {
  const separator = locale.value === 'zh' ? '、' : ', '
  return Array.isArray(values) ? values.join(separator) : ''
}

function splitTags(value) {
  return String(value || '')
    .split(/[、，,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item, index, values) => values.indexOf(item) === index)
}

function applyProfile(profile) {
  form.displayName = profile.displayName || ''
  form.email = profile.email || ''
  form.avatarUrl = profile.avatarUrl || ''
  form.country = profile.country || ''
  form.region = profile.region || ''
  form.age = profile.age ?? null
  form.chineseLevel = normalizeChineseLevel(profile.chineseLevel)
  form.bio = profile.bio || ''

  const teacher = profile.teacherProfile
  if (!teacher) return

  teacherVerifiedAt.value = teacher.verifiedAt ?? null
  form.teacherProfile.school = teacher.school || ''
  form.teacherProfile.title = teacher.title || ''
  form.teacherProfile.experienceYears = teacher.experienceYears || 0
  form.teacherProfile.hourlyRateYuan = (teacher.hourlyRateCents || 0) / 100
  form.teacherProfile.specialties = joinTags(teacher.specialties)
  form.teacherProfile.certificates = joinTags(teacher.certificates)
  form.teacherProfile.teachingStyle = joinTags(teacher.teachingStyle)
  form.teacherProfile.languages = joinTags(teacher.languages)
}

async function loadProfile() {
  loading.value = true
  errorMessage.value = ''
  try {
    const profile = await getProfile()
    applyProfile(profile)
    userStore.setSession(profile)
  } catch {
    errorMessage.value = t('accountOperations.profile.loadFailed')
  } finally {
    loading.value = false
  }
}

function chooseAvatar() {
  fileInput.value?.click()
}

function selectAvatar(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    ElMessage.warning(t('accountOperations.profile.avatarTypeError'))
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning(t('accountOperations.profile.avatarSizeError'))
    return
  }

  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  pendingAvatar.value = file
  previewUrl.value = URL.createObjectURL(file)
}

function teacherPayload() {
  return {
    school: form.teacherProfile.school,
    title: form.teacherProfile.title,
    experienceYears: form.teacherProfile.experienceYears,
    hourlyRateCents: Math.round(
      Number(form.teacherProfile.hourlyRateYuan || 0) * 100
    ),
    specialties: splitTags(form.teacherProfile.specialties),
    certificates: splitTags(form.teacherProfile.certificates),
    teachingStyle: splitTags(form.teacherProfile.teachingStyle),
    languages: splitTags(form.teacherProfile.languages)
  }
}

async function saveProfile() {
  if (!form.displayName.trim()) {
    ElMessage.warning(t('accountOperations.profile.displayNameRequired'))
    return
  }

  saving.value = true
  errorMessage.value = ''
  verificationResetNotice.value = false
  const wasVerified = Boolean(teacherVerifiedAt.value)
  let uploadedFile = null
  try {
    if (pendingAvatar.value) {
      uploadedFile = await uploadFile(pendingAvatar.value, 'avatar')
    }

    const payload = {
      displayName: form.displayName.trim(),
      avatarUrl: uploadedFile?.url || form.avatarUrl || null,
      country: form.country || null,
      region: form.region || null,
      age: form.age === '' ? null : form.age,
      bio: form.bio
    }
    if (isStudent.value) {
      payload.chineseLevel = normalizeChineseLevel(form.chineseLevel)
    }
    if (isTeacher.value) payload.teacherProfile = teacherPayload()

    const profile = await updateProfile(payload)
    const resetTriggered =
      Boolean(profile?.verificationReset) ||
      (isTeacher.value && wasVerified && !profile?.teacherProfile?.verifiedAt)
    applyProfile(profile)
    userStore.setSession(profile)
    pendingAvatar.value = null
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
    if (resetTriggered) {
      verificationResetNotice.value = true
      ElMessage.warning(localT('verificationResetToast'))
    } else {
      ElMessage.success(t('accountOperations.profile.saved'))
    }
  } catch {
    if (uploadedFile?.id) await deleteFile(uploadedFile.id).catch(() => {})
    errorMessage.value = t('accountOperations.profile.saveFailed')
  } finally {
    saving.value = false
  }
}

onMounted(loadProfile)
onBeforeUnmount(() => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
})
</script>

<template>
  <section class="account-sheet" aria-labelledby="profile-title">
    <header class="sheet-header">
      <div>
        <p class="eyebrow">{{ t('accountOperations.profile.eyebrow') }}</p>
        <h1 id="profile-title">{{ t('accountOperations.profile.title') }}</h1>
        <p>{{ t('accountOperations.profile.lead') }}</p>
      </div>
      <span class="role-seal" aria-hidden="true">
        {{
          isTeacher
            ? t('accountOperations.profile.teacherSeal')
            : t('accountOperations.profile.studentSeal')
        }}
      </span>
    </header>

    <el-skeleton v-if="loading" :rows="8" animated />
    <el-alert
      v-else-if="errorMessage && !form.email"
      :title="errorMessage"
      type="error"
      show-icon
      :closable="false"
    >
      <template #default>
        <el-button link type="primary" @click="loadProfile">
          {{ t('accountOperations.profile.retry') }}
        </el-button>
      </template>
    </el-alert>

    <el-form v-else label-position="top" @submit.prevent="saveProfile">
      <div class="profile-grid">
        <aside class="portrait-column">
          <button
            class="portrait-button"
            type="button"
            data-testid="profile-avatar-picker"
            @click="chooseAvatar"
          >
            <img
              :src="avatar"
              :alt="t('accountOperations.profile.avatarAlt')"
            />
            <span>{{ t('accountOperations.profile.changeAvatar') }}</span>
          </button>
          <input
            ref="fileInput"
            class="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            :aria-label="t('accountOperations.profile.changeAvatar')"
            @change="selectAvatar"
          />
          <p>{{ form.email }}</p>
          <small>{{ t('accountOperations.profile.avatarHint') }}</small>
        </aside>

        <div class="fields-column">
          <div class="two-column">
            <el-form-item
              :label="t('accountOperations.profile.fields.displayName')"
            >
              <el-input
                v-model="form.displayName"
                maxlength="80"
                autocomplete="name"
              />
            </el-form-item>
            <el-form-item
              v-if="isStudent"
              :label="t('accountOperations.profile.fields.chineseLevel')"
            >
              <el-select
                v-model="form.chineseLevel"
                clearable
                :placeholder="t('accountOperations.profile.selectLevel')"
              >
                <el-option
                  :label="t('accountOperations.profile.beginner')"
                  value="beginner"
                />
                <el-option
                  v-for="level in 6"
                  :key="level"
                  :label="`HSK ${level}`"
                  :value="`HSK${level}`"
                />
                <el-option :label="localT('nativeLevel')" value="native" />
              </el-select>
            </el-form-item>
            <el-form-item
              :label="t('accountOperations.profile.fields.country')"
            >
              <el-input
                v-model="form.country"
                maxlength="80"
                autocomplete="country-name"
              />
            </el-form-item>
            <el-form-item :label="t('accountOperations.profile.fields.region')">
              <el-input
                v-model="form.region"
                maxlength="120"
                autocomplete="address-level2"
              />
            </el-form-item>
            <el-form-item :label="t('accountOperations.profile.fields.age')">
              <el-input-number v-model="form.age" :min="6" :max="120" />
            </el-form-item>
          </div>

          <el-form-item :label="t('accountOperations.profile.fields.bio')">
            <el-input
              v-model="form.bio"
              type="textarea"
              :rows="4"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <div v-if="isTeacher" class="teacher-fields">
            <div class="section-marker">
              <span>{{
                t('accountOperations.profile.teacherSectionEyebrow')
              }}</span>
              <strong>{{
                t('accountOperations.profile.teacherSectionTitle')
              }}</strong>
            </div>
            <el-alert
              v-if="verificationResetNotice"
              class="verification-hint"
              data-testid="verification-reset-banner"
              type="warning"
              show-icon
              :closable="false"
              :title="localT('verificationResetTitle')"
              :description="localT('verificationResetDescription')"
            />
            <el-alert
              v-else
              class="verification-hint"
              :type="teacherVerifiedAt ? 'success' : 'info'"
              show-icon
              :closable="false"
              :title="
                teacherVerifiedAt
                  ? localT('verifiedSafeHint')
                  : localT('pendingGuidance')
              "
            />
            <div class="two-column">
              <el-form-item>
                <template #label>
                  <span class="credential-label">
                    {{ t('accountOperations.profile.fields.school') }}
                    <span class="credential-tag">{{
                      localT('requiresReviewBadge')
                    }}</span>
                  </span>
                </template>
                <el-input
                  v-model="form.teacherProfile.school"
                  maxlength="160"
                />
              </el-form-item>
              <el-form-item>
                <template #label>
                  <span class="credential-label">
                    {{ t('accountOperations.profile.fields.title') }}
                    <span class="credential-tag">{{
                      localT('requiresReviewBadge')
                    }}</span>
                  </span>
                </template>
                <el-input v-model="form.teacherProfile.title" maxlength="120" />
              </el-form-item>
              <el-form-item>
                <template #label>
                  <span class="credential-label">
                    {{ t('accountOperations.profile.fields.experience') }}
                    <span class="credential-tag">{{
                      localT('requiresReviewBadge')
                    }}</span>
                  </span>
                </template>
                <el-input-number
                  v-model="form.teacherProfile.experienceYears"
                  :min="0"
                  :max="80"
                />
              </el-form-item>
              <el-form-item :label="t('accountOperations.profile.fields.rate')">
                <el-input-number
                  v-model="form.teacherProfile.hourlyRateYuan"
                  :min="0"
                  :max="100000"
                  :precision="2"
                />
              </el-form-item>
            </div>
            <el-form-item
              :label="t('accountOperations.profile.fields.specialties')"
            >
              <el-input
                v-model="form.teacherProfile.specialties"
                :placeholder="t('accountOperations.profile.tagHint')"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <span class="credential-label">
                  {{ t('accountOperations.profile.fields.certificates') }}
                  <span class="credential-tag">{{
                    localT('requiresReviewBadge')
                  }}</span>
                </span>
              </template>
              <el-input
                v-model="form.teacherProfile.certificates"
                :placeholder="t('accountOperations.profile.tagHint')"
              />
            </el-form-item>
            <div class="two-column">
              <el-form-item
                :label="t('accountOperations.profile.fields.teachingStyle')"
              >
                <el-input
                  v-model="form.teacherProfile.teachingStyle"
                  :placeholder="t('accountOperations.profile.tagHint')"
                />
              </el-form-item>
              <el-form-item
                :label="t('accountOperations.profile.fields.languages')"
              >
                <el-input
                  v-model="form.teacherProfile.languages"
                  :placeholder="t('accountOperations.profile.tagHint')"
                />
              </el-form-item>
            </div>
          </div>
        </div>
      </div>

      <el-alert
        v-if="errorMessage"
        class="form-error"
        :title="errorMessage"
        type="error"
        show-icon
        :closable="false"
      />
      <footer class="sheet-actions">
        <span>{{ t('accountOperations.profile.saveNote') }}</span>
        <el-button
          type="primary"
          native-type="submit"
          :loading="saving"
          data-testid="profile-save"
        >
          {{ t('accountOperations.profile.save') }}
        </el-button>
      </footer>
    </el-form>
  </section>
</template>

<style scoped>
.account-sheet {
  min-height: 100%;
  padding: clamp(24px, 4vw, 48px);
  color: var(--color-ink);
  background:
    radial-gradient(
      circle at 92% 6%,
      color-mix(in srgb, var(--color-jade) 6%, transparent),
      transparent 30%
    ),
    linear-gradient(90deg, rgba(15, 38, 43, 0.025) 1px, transparent 1px) 0 0 /
      32px 32px,
    var(--color-surface);
}

.sheet-header,
.sheet-actions,
.profile-grid,
.two-column,
.section-marker {
  display: flex;
}

.sheet-header {
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 32px;
  border-bottom: 1px solid var(--color-line);
  padding-bottom: 24px;
}

.sheet-header h1 {
  margin: 4px 0 8px;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.025em;
}

.sheet-header p {
  max-width: 700px;
  margin: 0;
  color: var(--color-ink-muted);
  line-height: 1.7;
}

.eyebrow {
  color: var(--color-cinnabar) !important;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.role-seal {
  display: grid;
  width: 58px;
  height: 58px;
  flex: 0 0 auto;
  place-items: center;
  border: 2px solid var(--color-cinnabar);
  border-radius: var(--radius-sm);
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
  box-shadow: var(--shadow-xs);
  transform: rotate(3deg);
}

.profile-grid {
  align-items: flex-start;
  gap: clamp(28px, 5vw, 56px);
}

.portrait-column {
  width: min(220px, 28vw);
  flex: 0 0 auto;
  padding: 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-paper-soft);
  box-shadow: var(--shadow-xs);
  text-align: center;
}

.portrait-button {
  position: relative;
  width: 100%;
  min-height: 44px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-warm);
  cursor: pointer;
  aspect-ratio: 4 / 5;
}

.portrait-button img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--transition-base);
}

.portrait-button span {
  position: absolute;
  inset: auto 0 0;
  padding: 12px;
  color: #fffdf8;
  background: rgba(15, 38, 43, 0.9);
  font-size: 0.8125rem;
  font-weight: 600;
  backdrop-filter: blur(8px);
  transform: translateY(100%);
  transition: transform var(--transition-fast);
}

.portrait-button:hover img,
.portrait-button:focus-visible img {
  transform: scale(1.035);
}

.portrait-button:hover span,
.portrait-button:focus-visible span {
  transform: translateY(0);
}

.portrait-button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 3px;
}

.portrait-column p {
  margin: 14px 0 4px;
  overflow-wrap: anywhere;
  color: var(--color-ink);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
}

.portrait-column small {
  display: block;
  color: var(--color-ink-subtle);
  font-size: 0.75rem;
  line-height: 1.5;
}

.fields-column {
  min-width: 0;
  flex: 1;
}

.two-column {
  flex-wrap: wrap;
  gap: 0 22px;
}

.two-column > * {
  min-width: min(220px, 100%);
  flex: 1 1 calc(50% - 11px);
}

:deep(.el-select),
:deep(.el-input-number) {
  width: 100%;
}

.teacher-fields {
  margin-top: 28px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  padding: 24px;
  background: var(--color-paper-tint);
}

.verification-hint {
  margin-bottom: 20px;
}

.credential-label {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.credential-tag {
  border: 1px solid rgba(179, 66, 52, 0.28);
  border-radius: var(--radius-pill);
  padding: 2px 9px;
  color: var(--color-cinnabar-hover);
  background: var(--color-danger-soft);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.4;
}

.section-marker {
  align-items: baseline;
  flex-wrap: wrap;
  gap: 10px 14px;
  margin-bottom: 20px;
}

.section-marker span {
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.section-marker strong {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 700;
}

.sheet-actions {
  align-items: center;
  justify-content: flex-end;
  gap: 20px;
  margin-top: 28px;
  border-top: 1px solid var(--color-line);
  padding-top: 20px;
}

.sheet-actions span {
  color: var(--color-ink-muted);
  font-size: 0.8125rem;
}

.sheet-actions :deep(.el-button--primary) {
  min-width: 152px;
  min-height: 44px;
  border-color: var(--color-jade);
  border-radius: var(--radius-sm);
  background: var(--color-jade);
  font-weight: 600;
}

.sheet-actions :deep(.el-button--primary:hover:not(:disabled)) {
  border-color: var(--color-jade-hover);
  background: var(--color-jade-hover);
}

.form-error {
  margin-top: 20px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  clip-path: inset(50%);
}

@media (max-width: 760px) {
  .account-sheet {
    padding: 20px 16px;
  }

  .profile-grid {
    flex-direction: column;
  }

  .portrait-column {
    width: min(200px, 64vw);
  }

  .teacher-fields {
    padding: 18px 14px;
  }

  .sheet-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .sheet-actions :deep(.el-button) {
    width: 100%;
  }
}

@media (max-width: 420px) {
  .sheet-header {
    gap: 12px;
  }

  .role-seal {
    width: 48px;
    height: 48px;
    font-size: 1.4rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .portrait-button img,
  .portrait-button span {
    transition: none;
  }
}
</style>
