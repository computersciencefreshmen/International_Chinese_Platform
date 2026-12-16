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
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const fileInput = ref(null)
const pendingAvatar = ref(null)
const previewUrl = ref('')
const teacherVerifiedAt = ref(null)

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

const isTeacher = computed(() => userStore.role === 'teacher')
const avatar = computed(
  () => previewUrl.value || form.avatarUrl || defaultAvatar
)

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
  form.chineseLevel = profile.chineseLevel ?? null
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
      chineseLevel: form.chineseLevel || null,
      bio: form.bio
    }
    if (isTeacher.value) payload.teacherProfile = teacherPayload()

    const profile = await updateProfile(payload)
    applyProfile(profile)
    userStore.setSession(profile)
    pendingAvatar.value = null
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
    ElMessage.success(t('accountOperations.profile.saved'))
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
              class="verification-hint"
              :type="teacherVerifiedAt ? 'warning' : 'info'"
              show-icon
              :closable="false"
              :title="
                teacherVerifiedAt
                  ? t('accountOperations.profile.verifiedWarning')
                  : t('accountOperations.profile.pendingReview')
              "
            />
            <div class="two-column">
              <el-form-item
                :label="t('accountOperations.profile.fields.school')"
              >
                <el-input
                  v-model="form.teacherProfile.school"
                  maxlength="160"
                />
              </el-form-item>
              <el-form-item
                :label="t('accountOperations.profile.fields.title')"
              >
                <el-input v-model="form.teacherProfile.title" maxlength="120" />
              </el-form-item>
              <el-form-item
                :label="t('accountOperations.profile.fields.experience')"
              >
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
            <el-form-item
              :label="t('accountOperations.profile.fields.certificates')"
            >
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
  --ink: var(--color-ink, #102a2f);
  --muted: var(--color-text-muted, #62757a);
  --paper: var(--color-surface, #fffdf7);
  --cinnabar: var(--color-cinnabar, #b64738);
  min-height: 100%;
  padding: clamp(24px, 4vw, 52px);
  color: var(--ink);
  background:
    linear-gradient(90deg, rgba(16, 42, 47, 0.035) 1px, transparent 1px) 0 0 /
      32px 32px,
    var(--paper);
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
  margin-bottom: 34px;
  border-bottom: 1px solid var(--color-line, rgba(16, 42, 47, 0.16));
  padding-bottom: 24px;
}

.sheet-header h1 {
  margin: 4px 0 8px;
  font-family: var(--font-display);
  font-size: clamp(28px, 4vw, 44px);
  letter-spacing: -0.035em;
}

.sheet-header p {
  max-width: 700px;
  margin: 0;
  color: var(--muted);
  line-height: 1.7;
}

.eyebrow {
  color: var(--cinnabar) !important;
  font:
    700 11px/1.4 ui-monospace,
    monospace;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.role-seal {
  display: grid;
  width: 58px;
  height: 58px;
  flex: 0 0 auto;
  place-items: center;
  border: 2px solid var(--cinnabar);
  border-radius: var(--radius-control, 10px);
  color: var(--cinnabar);
  font-family: var(--font-display);
  font-size: 28px;
  transform: rotate(3deg);
}

.profile-grid {
  align-items: flex-start;
  gap: clamp(28px, 5vw, 72px);
}

.portrait-column {
  width: min(220px, 28vw);
  flex: 0 0 auto;
  text-align: center;
}

.portrait-button {
  position: relative;
  width: 100%;
  min-height: 44px;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: var(--radius-card, 16px);
  background: #e6e8e1;
  cursor: pointer;
  aspect-ratio: 4 / 5;
}

.portrait-button img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.25s ease;
}

.portrait-button span {
  position: absolute;
  inset: auto 0 0;
  padding: 12px;
  color: #fffdf7;
  background: rgba(16, 42, 47, 0.9);
  transform: translateY(100%);
  transition: transform 0.2s ease;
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
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 3px;
}

.portrait-column p {
  margin: 14px 0 4px;
  overflow-wrap: anywhere;
  font-family: ui-monospace, monospace;
  font-size: 12px;
}

.portrait-column small {
  color: var(--muted);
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
  margin-top: 30px;
  border-top: 1px solid var(--color-line, rgba(16, 42, 47, 0.14));
  padding-top: 26px;
}

.verification-hint {
  margin-bottom: 20px;
}

.section-marker {
  align-items: baseline;
  gap: 14px;
  margin-bottom: 22px;
}

.section-marker span {
  color: var(--cinnabar);
  font:
    700 10px ui-monospace,
    monospace;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.section-marker strong {
  font-family: var(--font-display);
  font-size: 20px;
}

.sheet-actions {
  align-items: center;
  justify-content: flex-end;
  gap: 22px;
  margin-top: 28px;
}

.sheet-actions span {
  color: var(--muted);
  font-size: 13px;
}

.sheet-actions :deep(.el-button--primary) {
  min-width: 140px;
  min-height: 44px;
  border-color: var(--ink);
  border-radius: var(--radius-control, 10px);
  background: var(--ink);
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
    padding-inline: 16px;
  }

  .profile-grid {
    flex-direction: column;
  }

  .portrait-column {
    width: min(160px, 56vw);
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
    font-size: 23px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .portrait-button img,
  .portrait-button span {
    transition: none;
  }
}
</style>
