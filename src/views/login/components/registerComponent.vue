<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import InputComponent from '@/components/basic/InputComponent.vue'
import MyButton from '@/components/basic/MyButton.vue'
import { sendEmail } from '@/api/universal.js'
import { useStudentStore, useUserStore } from '@/stores'

const emit = defineEmits(['switch-to-login'])
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const { t: localT } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      errors: {
        emailRegistered: '该邮箱已注册对应角色账号，请直接登录或更换邮箱。',
        codeRateLimited: '验证码发送过于频繁，请稍后再试。',
        codeOrValidation:
          '注册信息或验证码无效，请返回核对邮箱与验证码后重试。',
        registerRateLimited: '提交过于频繁，请稍候片刻再试。'
      }
    },
    en: {
      errors: {
        emailRegistered:
          'This email is already registered for that role. Sign in instead or use another email.',
        codeRateLimited:
          'Too many verification code requests. Please wait a moment and try again.',
        codeOrValidation:
          'Some registration details or the verification code are invalid or expired. Check Step 1 and try again.',
        registerRateLimited:
          'Too many registration attempts. Please wait a moment and try again.'
      }
    }
  }
})
const studentStore = useStudentStore()
const userStore = useUserStore()

const DRAFT_KEY = 'gcep-registration-draft-v2'
const roleRoutes = {
  student: '/student/home',
  teacher: '/teacher/home'
}

const readDraft = () => {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}')
    return {
      currentStep: [1, 2, 3].includes(Number(draft.currentStep))
        ? Number(draft.currentStep)
        : 1,
      role: ['student', 'teacher'].includes(draft.role)
        ? draft.role
        : 'student',
      member: {
        name: typeof draft.member?.name === 'string' ? draft.member.name : '',
        nationality:
          typeof draft.member?.nationality === 'string'
            ? draft.member.nationality
            : '',
        region:
          typeof draft.member?.region === 'string' ? draft.member.region : '',
        age: typeof draft.member?.age === 'string' ? draft.member.age : ''
      },
      studentLevel: [
        'beginner',
        'HSK1',
        'HSK2',
        'HSK3',
        'HSK4',
        'HSK5',
        'HSK6'
      ].includes(draft.studentLevel)
        ? draft.studentLevel
        : null,
      learningGoal:
        typeof draft.learningGoal === 'string' ? draft.learningGoal : '',
      certificates: Array.isArray(draft.certificates)
        ? draft.certificates.filter((item) => typeof item === 'string')
        : [],
      teacherReviewAcknowledged: draft.teacherReviewAcknowledged === true,
      agreedToTerms: draft.agreedToTerms === true
    }
  } catch {
    return {
      currentStep: 1,
      role: 'student',
      member: { name: '', nationality: '', region: '', age: '' },
      studentLevel: null,
      learningGoal: '',
      certificates: [],
      teacherReviewAcknowledged: false,
      agreedToTerms: false
    }
  }
}

const draft = readDraft()
const requestedRole = ['student', 'teacher'].includes(route.query.role)
  ? route.query.role
  : null
const currentStep = ref(draft.currentStep)
const stepHeading = ref(null)
const role = ref(requestedRole || draft.role)
const isSubmitting = ref(false)
const sentEmail = ref('')
const credentials = ref({
  email: '',
  code: '',
  password: '',
  rePassword: ''
})
const member = ref(draft.member)
const studentLevel = ref(draft.studentLevel)
const learningGoal = ref(draft.learningGoal)
const selectedCertificates = ref(draft.certificates)
const teacherReviewAcknowledged = ref(draft.teacherReviewAcknowledged)
const agreedToTerms = ref(draft.agreedToTerms)

const credentialErrors = ref({
  role: '',
  email: '',
  code: '',
  password: '',
  rePassword: '',
  terms: ''
})
const memberErrors = ref({
  name: '',
  nationality: '',
  region: '',
  age: ''
})
const profileErrors = ref({ level: '', teacherReview: '' })
const submitError = ref('')

const steps = [
  { number: 1, key: 'auth.register.steps.account' },
  { number: 2, key: 'auth.register.steps.profile' },
  { number: 3, key: 'auth.register.steps.learning' }
]

const registrationRoles = [
  {
    value: 'student',
    titleKey: 'auth.roles.student',
    descriptionKey: 'auth.register.roleDescriptions.student',
    mark: '01'
  },
  {
    value: 'teacher',
    titleKey: 'auth.roles.teacher',
    descriptionKey: 'auth.register.roleDescriptions.teacher',
    mark: '02'
  }
]

const studentLevels = [
  {
    value: 'beginner',
    title: 'Starter',
    descriptionKey: 'auth.register.levels.beginner'
  },
  {
    value: 'HSK1',
    title: 'HSK 1',
    descriptionKey: 'auth.register.levels.hsk1'
  },
  {
    value: 'HSK2',
    title: 'HSK 2',
    descriptionKey: 'auth.register.levels.hsk2'
  },
  {
    value: 'HSK3',
    title: 'HSK 3',
    descriptionKey: 'auth.register.levels.hsk3'
  },
  {
    value: 'HSK4',
    title: 'HSK 4',
    descriptionKey: 'auth.register.levels.hsk4'
  },
  {
    value: 'HSK5',
    title: 'HSK 5',
    descriptionKey: 'auth.register.levels.hsk5'
  },
  { value: 'HSK6', title: 'HSK 6', descriptionKey: 'auth.register.levels.hsk6' }
]

const teacherCertificates = [
  {
    value: '国际中文教师证书',
    labelKey: 'auth.register.certificates.international'
  },
  { value: '对外汉语教师资格证', labelKey: 'auth.register.certificates.tcsl' },
  {
    value: '汉语作为外语教学能力证书',
    labelKey: 'auth.register.certificates.ability'
  },
  {
    value: '普通话水平测试证书',
    labelKey: 'auth.register.certificates.mandarin'
  }
]

const verificationKey = computed(
  () => `${role.value}:${credentials.value.email.trim().toLowerCase()}`
)
const isStudent = computed(() => role.value === 'student')
const finalStepTitle = computed(() =>
  isStudent.value
    ? t('auth.register.studentStepTitle')
    : t('auth.register.teacherStepTitle')
)

const safeRedirect = (value) => {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return null
  }

  try {
    const destination = new URL(value, window.location.origin)
    if (destination.origin !== window.location.origin) return null
    if (destination.pathname === '/login') return null
    return `${destination.pathname}${destination.search}${destination.hash}`
  } catch {
    return null
  }
}

watch(
  [
    currentStep,
    role,
    member,
    studentLevel,
    learningGoal,
    selectedCertificates,
    teacherReviewAcknowledged,
    agreedToTerms
  ],
  ([
    step,
    nextRole,
    nextMember,
    nextLevel,
    goal,
    certificates,
    review,
    terms
  ]) => {
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          currentStep: step,
          role: nextRole,
          member: nextMember,
          studentLevel: nextLevel,
          learningGoal: goal,
          certificates,
          teacherReviewAcknowledged: review,
          agreedToTerms: terms
        })
      )
    } catch {
      // 注册流程在禁用 sessionStorage 的隐私模式中仍可继续。
    }
  },
  { deep: true }
)

watch(
  () => [credentials.value.email, role.value],
  () => {
    sentEmail.value = ''
    credentials.value.code = ''
    submitError.value = ''
  }
)

watch(currentStep, async () => {
  submitError.value = ''
  await nextTick()
  stepHeading.value?.focus()
})

const clearCredentialErrors = () => {
  Object.keys(credentialErrors.value).forEach((key) => {
    credentialErrors.value[key] = ''
  })
}

const validateEmailTarget = () => {
  credentialErrors.value.role = ''
  credentialErrors.value.email = ''
  const email = credentials.value.email.trim()

  if (!role.value) credentialErrors.value.role = t('auth.errors.roleRequired')
  if (!email) credentialErrors.value.email = t('auth.errors.emailRequired')
  else if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    credentialErrors.value.email = t('auth.errors.emailInvalid')
  }

  return !credentialErrors.value.role && !credentialErrors.value.email
}

const requestVerificationCode = async () => {
  if (!validateEmailTarget()) return false

  try {
    const email = credentials.value.email.trim()
    const response = await sendEmail(email, role.value)
    const developmentCode = response.data?.data?.developmentCode
    sentEmail.value = email

    if (developmentCode) {
      credentials.value.code = String(developmentCode)
      ElMessage.success(t('auth.messages.codeSentDevelopment'))
    } else {
      ElMessage.success(t('auth.messages.codeSent'))
    }
    return true
  } catch (error) {
    const statusCode = Number(error?.response?.status)
    const serverMsg = String(error?.response?.data?.msg || '').trim()
    let message = t('auth.errors.codeSendFailed')

    if (statusCode === 409) {
      message = localT('errors.emailRegistered')
    } else if (statusCode === 429) {
      message = localT('errors.codeRateLimited')
    } else if (
      statusCode >= 400 &&
      statusCode < 500 &&
      locale.value === 'zh' &&
      serverMsg
    ) {
      message = serverMsg
    }

    credentialErrors.value.email = message
    if (!error?.messageShown) {
      ElMessage.error(message)
    }
    return false
  }
}

const validateAccountStep = () => {
  clearCredentialErrors()
  validateEmailTarget()

  if (!/^\d{6}$/.test(credentials.value.code.trim())) {
    credentialErrors.value.code = t('auth.errors.codeInvalid')
  }

  if (!credentials.value.password) {
    credentialErrors.value.password = t('auth.errors.passwordRequired')
  } else if (
    credentials.value.password.length < 8 ||
    credentials.value.password.length > 128 ||
    !/[A-Za-z]/.test(credentials.value.password) ||
    !/\d/.test(credentials.value.password)
  ) {
    credentialErrors.value.password = t('auth.errors.passwordStrength')
  }

  if (!credentials.value.rePassword) {
    credentialErrors.value.rePassword = t(
      'auth.errors.passwordConfirmationRequired'
    )
  } else if (credentials.value.password !== credentials.value.rePassword) {
    credentialErrors.value.rePassword = t('auth.errors.passwordMismatch')
  }

  if (!agreedToTerms.value) {
    credentialErrors.value.terms = t('auth.errors.termsRequired')
  }

  return Object.values(credentialErrors.value).every((value) => !value)
}

const validateMemberStep = () => {
  Object.keys(memberErrors.value).forEach((key) => {
    memberErrors.value[key] = ''
  })

  if (!member.value.name.trim())
    memberErrors.value.name = t('auth.errors.nameRequired')
  if (!member.value.nationality.trim()) {
    memberErrors.value.nationality = t('auth.errors.nationalityRequired')
  }
  if (!member.value.region.trim()) {
    memberErrors.value.region = t('auth.errors.regionRequired')
  }

  const age = Number(member.value.age)
  if (!Number.isInteger(age) || age < 6 || age > 120) {
    memberErrors.value.age = t('auth.errors.ageInvalid')
  }

  return Object.values(memberErrors.value).every((value) => !value)
}

const validateFinalStep = () => {
  profileErrors.value.level = ''
  profileErrors.value.teacherReview = ''

  if (isStudent.value && !studentLevel.value) {
    profileErrors.value.level = t('auth.errors.levelRequired')
  }
  if (!isStudent.value && !teacherReviewAcknowledged.value) {
    profileErrors.value.teacherReview = t('auth.errors.teacherReviewRequired')
  }

  return !profileErrors.value.level && !profileErrors.value.teacherReview
}

const nextStep = () => {
  if (currentStep.value === 1 && !validateAccountStep()) return
  if (currentStep.value === 2 && !validateMemberStep()) return
  currentStep.value = Math.min(currentStep.value + 1, 3)
}

const previousStep = () => {
  currentStep.value = Math.max(currentStep.value - 1, 1)
}

const handleRegister = async () => {
  submitError.value = ''
  if (!validateFinalStep() || isSubmitting.value) return

  isSubmitting.value = true
  try {
    const profile = await userStore.register({
      email: credentials.value.email.trim(),
      password: credentials.value.password,
      verificationCode: credentials.value.code.trim(),
      role: role.value,
      displayName: member.value.name.trim(),
      country: member.value.nationality.trim(),
      region: member.value.region.trim(),
      age: Number(member.value.age),
      chineseLevel: isStudent.value ? studentLevel.value : null,
      bio: isStudent.value ? learningGoal.value.trim() : undefined,
      certificates: isStudent.value ? undefined : selectedCertificates.value
    })

    if (!profile) throw new Error(t('auth.errors.invalidProfile'))

    if (profile.role === 'student') studentStore.setUserInfo(profile)
    else studentStore.clearUserInfo()

    try {
      sessionStorage.removeItem(DRAFT_KEY)
    } catch {
      // 清理失败不会影响 Cookie 会话。
    }

    ElMessage.success(t('auth.messages.registerSuccess'))
    const requestedPath = safeRedirect(route.query.redirect)
    if (profile.role === 'student' && requestedPath) {
      await router.replace(requestedPath)
    } else {
      if (profile.role !== 'student' && requestedPath) {
        ElMessage.info(t('auth.messages.roleRedirected'))
      }
      await router.replace(roleRoutes[profile.role] || '/')
    }
  } catch (error) {
    const statusCode = Number(error?.response?.status)
    const serverMsg = String(error?.response?.data?.msg || '').trim()
    let message = t('auth.errors.registerFailed')

    if (error?.message === t('auth.errors.invalidProfile')) {
      message = error.message
    } else if (statusCode === 409) {
      message = localT('errors.emailRegistered')
    } else if (statusCode === 429) {
      message = localT('errors.registerRateLimited')
    } else if (statusCode === 400 || statusCode === 422) {
      message =
        locale.value === 'zh' && serverMsg
          ? serverMsg
          : localT('errors.codeOrValidation')
    } else if (
      statusCode >= 400 &&
      statusCode < 500 &&
      locale.value === 'zh' &&
      serverMsg
    ) {
      message = serverMsg
    }

    submitError.value = message
    if (!error?.messageShown) {
      ElMessage.error(message)
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section class="register-card" aria-labelledby="register-title">
    <div class="register-heading">
      <p>{{ t('auth.register.eyebrow') }}</p>
      <h2 id="register-title">{{ t('auth.register.title') }}</h2>
      <span>{{ t('auth.register.description') }}</span>
    </div>

    <ol class="stepper" :aria-label="t('auth.register.progressLabel')">
      <li
        v-for="item in steps"
        :key="item.number"
        :class="{
          active: currentStep === item.number,
          complete: currentStep > item.number
        }"
        :aria-current="currentStep === item.number ? 'step' : undefined"
      >
        <span>{{ currentStep > item.number ? '✓' : item.number }}</span>
        <b>{{ t(item.key) }}</b>
      </li>
    </ol>

    <form
      novalidate
      @submit.prevent="currentStep === 3 ? handleRegister() : nextStep()"
    >
      <Transition name="step-shift" mode="out-in">
        <div v-if="currentStep === 1" key="account" class="step-panel">
          <div ref="stepHeading" class="step-heading" tabindex="-1">
            <span>01</span>
            <div>
              <h3>{{ t('auth.register.accountTitle') }}</h3>
              <p>{{ t('auth.register.accountDescription') }}</p>
            </div>
          </div>

          <fieldset class="registration-role">
            <legend>{{ t('auth.roleLegend') }}</legend>
            <div class="registration-role-grid">
              <label v-for="item in registrationRoles" :key="item.value">
                <input
                  v-model="role"
                  type="radio"
                  name="registration-role"
                  :value="item.value"
                />
                <span>
                  <b aria-hidden="true">{{ item.mark }}</b>
                  <span>
                    <strong>{{ t(item.titleKey) }}</strong>
                    <small>{{ t(item.descriptionKey) }}</small>
                  </span>
                </span>
              </label>
            </div>
            <p v-if="credentialErrors.role" class="inline-error" role="alert">
              {{ credentialErrors.role }}
            </p>
          </fieldset>

          <InputComponent
            id="register-email"
            v-model="credentials.email"
            type="email"
            name="email"
            autocomplete="email"
            inputmode="email"
            :label="t('auth.fields.email')"
            :placeholder="t('auth.placeholders.fullEmail')"
            :error="credentialErrors.email"
            required
          />

          <InputComponent
            :key="verificationKey"
            id="register-code"
            v-model="credentials.code"
            name="verification-code"
            autocomplete="one-time-code"
            inputmode="numeric"
            maxlength="6"
            :label="t('auth.fields.verificationCode')"
            :placeholder="t('auth.placeholders.verificationCode')"
            :error="credentialErrors.code"
            :request-code="requestVerificationCode"
            :code-button-label="t('auth.actions.sendCode')"
            :code-busy-label="t('auth.actions.sendingCode')"
            :countdown-label="
              t('auth.register.codeCountdown', { seconds: '{seconds}' })
            "
            show-countdown
            required
          />

          <div v-if="sentEmail" class="code-notice" role="status">
            <span aria-hidden="true">✓</span>
            <p>
              {{ t('auth.register.codeSentTo', { email: sentEmail }) }}
              <small>{{ t('auth.register.codeValidity') }}</small>
            </p>
          </div>

          <div class="password-grid">
            <InputComponent
              id="register-password"
              v-model="credentials.password"
              type="password"
              name="new-password"
              autocomplete="new-password"
              :label="t('auth.fields.password')"
              :placeholder="t('auth.placeholders.newPassword')"
              :error="credentialErrors.password"
              required
            />
            <InputComponent
              id="register-password-confirmation"
              v-model="credentials.rePassword"
              type="password"
              name="password-confirmation"
              autocomplete="new-password"
              :label="t('auth.fields.confirmPassword')"
              :placeholder="t('auth.placeholders.confirmPassword')"
              :error="credentialErrors.rePassword"
              required
            />
          </div>
          <p class="password-hint">{{ t('auth.register.passwordHint') }}</p>

          <label class="terms-check">
            <input v-model="agreedToTerms" type="checkbox" required />
            <span>
              {{ t('auth.register.agreePrefix') }}
              <RouterLink
                to="/legal/terms"
                target="_blank"
                rel="noopener noreferrer"
                >{{ t('auth.terms') }}</RouterLink
              >
              {{ t('auth.register.and') }}
              <RouterLink
                to="/legal/privacy"
                target="_blank"
                rel="noopener noreferrer"
                >{{ t('auth.privacy') }}</RouterLink
              >
            </span>
          </label>
          <p v-if="credentialErrors.terms" class="inline-error" role="alert">
            {{ credentialErrors.terms }}
          </p>
        </div>

        <div v-else-if="currentStep === 2" key="profile" class="step-panel">
          <div ref="stepHeading" class="step-heading" tabindex="-1">
            <span>02</span>
            <div>
              <h3>{{ t('auth.register.profileTitle') }}</h3>
              <p>{{ t('auth.register.profileDescription') }}</p>
            </div>
          </div>

          <InputComponent
            id="register-name"
            v-model="member.name"
            name="display-name"
            autocomplete="name"
            :label="t('auth.fields.name')"
            :placeholder="t('auth.placeholders.name')"
            :error="memberErrors.name"
            required
          />
          <div class="profile-grid">
            <InputComponent
              id="register-nationality"
              v-model="member.nationality"
              name="country"
              autocomplete="country-name"
              :label="t('auth.fields.nationality')"
              :placeholder="t('auth.placeholders.nationality')"
              :error="memberErrors.nationality"
              required
            />
            <InputComponent
              id="register-region"
              v-model="member.region"
              name="region"
              autocomplete="address-level1"
              :label="t('auth.fields.region')"
              :placeholder="t('auth.placeholders.region')"
              :error="memberErrors.region"
              required
            />
          </div>
          <InputComponent
            id="register-age"
            v-model="member.age"
            type="number"
            name="age"
            inputmode="numeric"
            min="6"
            max="120"
            :label="t('auth.fields.age')"
            :placeholder="t('auth.placeholders.age')"
            :error="memberErrors.age"
            required
          />
          <aside class="privacy-note">
            <span aria-hidden="true">i</span>
            <p>
              <strong>{{ t('auth.register.privacyNoteTitle') }}</strong>
              {{ t('auth.register.privacyNote') }}
            </p>
          </aside>
        </div>

        <div v-else key="learning" class="step-panel">
          <div ref="stepHeading" class="step-heading" tabindex="-1">
            <span>03</span>
            <div>
              <h3>{{ finalStepTitle }}</h3>
              <p>
                {{
                  isStudent
                    ? t('auth.register.studentStepDescription')
                    : t('auth.register.teacherStepDescription')
                }}
              </p>
            </div>
          </div>

          <template v-if="isStudent">
            <fieldset class="level-fieldset">
              <legend>{{ t('auth.register.levelLegend') }}</legend>
              <div class="level-grid">
                <label v-for="item in studentLevels" :key="item.value">
                  <input
                    v-model="studentLevel"
                    type="radio"
                    name="student-level"
                    :value="item.value"
                  />
                  <span>
                    <strong>{{ item.title }}</strong>
                    <small>{{ t(item.descriptionKey) }}</small>
                  </span>
                </label>
              </div>
              <p v-if="profileErrors.level" class="inline-error" role="alert">
                {{ profileErrors.level }}
              </p>
            </fieldset>

            <label class="textarea-field" for="learning-goal">
              <span>{{ t('auth.register.learningGoalLabel') }}</span>
              <textarea
                id="learning-goal"
                v-model="learningGoal"
                name="learning-goal"
                maxlength="500"
                :placeholder="t('auth.register.learningGoalPlaceholder')"
              ></textarea>
              <small>{{ learningGoal.length }}/500</small>
            </label>
          </template>

          <template v-else>
            <fieldset class="certificate-fieldset">
              <legend>{{ t('auth.register.certificateLegend') }}</legend>
              <p>{{ t('auth.register.certificateHelp') }}</p>
              <div class="certificate-list">
                <label
                  v-for="certificate in teacherCertificates"
                  :key="certificate.value"
                >
                  <input
                    v-model="selectedCertificates"
                    type="checkbox"
                    name="teacher-certificates"
                    :value="certificate.value"
                  />
                  <span>{{ t(certificate.labelKey) }}</span>
                </label>
              </div>
            </fieldset>

            <aside class="review-note">
              <span class="review-mark" aria-hidden="true">03</span>
              <div>
                <strong>{{ t('auth.register.teacherReviewTitle') }}</strong>
                <p>{{ t('auth.register.teacherReviewDescription') }}</p>
              </div>
            </aside>

            <label class="review-check">
              <input
                v-model="teacherReviewAcknowledged"
                type="checkbox"
                required
              />
              <span>{{ t('auth.register.teacherReviewAcknowledgement') }}</span>
            </label>
            <p
              v-if="profileErrors.teacherReview"
              class="inline-error"
              role="alert"
            >
              {{ profileErrors.teacherReview }}
            </p>
          </template>
        </div>
      </Transition>

      <p
        v-if="submitError"
        class="inline-error submit-error"
        role="alert"
        aria-live="assertive"
      >
        {{ submitError }}
      </p>

      <div class="wizard-actions">
        <MyButton
          v-if="currentStep > 1"
          type="default"
          native-type="button"
          @click="previousStep"
        >
          {{ t('auth.actions.back') }}
        </MyButton>
        <MyButton
          class="next-button"
          type="primary"
          size="large"
          native-type="submit"
          :loading="isSubmitting"
          :disabled="isSubmitting"
        >
          {{
            currentStep === 3
              ? t('auth.actions.createAccount')
              : t('auth.actions.next')
          }}
        </MyButton>
      </div>
    </form>

    <p class="login-switch">
      {{ t('auth.haveAccount') }}
      <button type="button" @click="emit('switch-to-login')">
        {{ t('auth.actions.login') }}
      </button>
    </p>
  </section>
</template>

<style scoped>
.register-card {
  width: 100%;
  color: #102a2f;
}

.register-heading > p {
  margin: 0 0 10px;
  color: #b64738;
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.17em;
  text-transform: uppercase;
}

.register-heading h2 {
  margin: 0;
  font-family: Georgia, 'Noto Serif SC', 'Songti SC', serif;
  font-size: clamp(1.75rem, 3vw, 2.3rem);
  font-weight: 560;
}

.register-heading > span {
  display: block;
  margin-top: 7px;
  color: var(--color-ink-muted, #435658);
  line-height: 1.6;
}

.stepper {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 26px 0 30px;
  padding: 0;
  list-style: none;
}

.stepper li {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 6px;
  color: var(--color-ink-muted, #435658);
  font-size: 0.75rem;
  text-align: center;
}

.stepper li::before {
  position: absolute;
  z-index: 0;
  top: 15px;
  right: 50%;
  width: 100%;
  height: 1px;
  background: #d7dcd9;
  content: '';
}

.stepper li:first-child::before {
  display: none;
}

.stepper li > span {
  z-index: 1;
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid #c9d2cf;
  border-radius: 50%;
  background: #fffdf7;
  font-family: ui-monospace, monospace;
}

.stepper li.active,
.stepper li.complete {
  color: #173a40;
}

.stepper li.active > span,
.stepper li.complete > span {
  border-color: #2f746b;
  color: #fffdf7;
  background: #2f746b;
}

.stepper li.complete::before {
  background: #2f746b;
}

.step-heading {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  margin-bottom: 24px;
}

.step-heading:focus {
  outline: none;
}

.step-heading > span {
  padding-top: 4px;
  color: #80591c;
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  letter-spacing: 0.08em;
}

.step-heading h3 {
  margin: 0;
  font-family: Georgia, 'Noto Serif SC', serif;
  font-size: 1.25rem;
}

.step-heading p {
  margin: 5px 0 0;
  color: var(--color-ink-muted, #435658);
  font-size: 0.875rem;
  line-height: 1.55;
}

.registration-role,
.level-fieldset,
.certificate-fieldset {
  margin: 0 0 20px;
  border: 0;
  padding: 0;
}

.registration-role legend,
.level-fieldset legend,
.certificate-fieldset legend {
  margin-bottom: 9px;
  color: #173a40;
  font-size: 0.875rem;
  font-weight: 650;
}

.registration-role-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.registration-role-grid label,
.level-grid label {
  cursor: pointer;
}

.registration-role-grid input,
.level-grid input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.registration-role-grid label > span {
  display: flex;
  min-height: 74px;
  align-items: center;
  gap: 10px;
  border: 1px solid #d1d8d5;
  border-radius: 10px;
  padding: 12px;
  background: #fffdf7;
}

.registration-role-grid label > span > b {
  display: grid;
  width: 36px;
  height: 36px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 10px;
  color: #2f746b;
  background: #e8f0ec;
  font-family: Georgia, 'Noto Serif SC', serif;
}

.registration-role-grid label > span > span {
  display: grid;
  gap: 2px;
}

.registration-role-grid small,
.level-grid small {
  color: var(--color-ink-muted, #435658);
  font-size: 0.75rem;
  line-height: 1.4;
}

.registration-role-grid input:checked + span,
.level-grid input:checked + span {
  border-color: #2f746b;
  background: #eef4f0;
  box-shadow: inset 0 0 0 1px #2f746b;
}

.registration-role-grid input:focus-visible + span,
.level-grid input:focus-visible + span,
.terms-check input:focus-visible,
.review-check input:focus-visible,
.certificate-list input:focus-visible,
.login-switch button:focus-visible,
.textarea-field textarea:focus-visible {
  outline: 3px solid #1769d2;
  outline-offset: 2px;
}

.password-grid,
.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.password-hint {
  margin: -10px 0 18px;
  color: #566b70;
  font-size: 0.75rem;
}

.code-notice,
.privacy-note,
.review-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: -4px 0 18px;
  border: 1px solid #c8dcd3;
  border-radius: 10px;
  padding: 11px 13px;
  color: #2d5f58;
  background: #edf4f0;
  font-size: 0.8rem;
}

.code-notice > span,
.privacy-note > span,
.review-mark {
  display: grid;
  width: 23px;
  height: 23px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  color: #fffdf7;
  background: #2f746b;
  font-size: 0.75rem;
  font-weight: 750;
}

.code-notice p,
.privacy-note p,
.review-note p {
  margin: 0;
  line-height: 1.5;
}

.code-notice small {
  display: block;
  margin-top: 2px;
  color: var(--color-ink-muted, #435658);
}

.terms-check,
.review-check,
.certificate-list label {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  color: #52696d;
  font-size: 0.82rem;
  line-height: 1.6;
}

.terms-check input,
.review-check input,
.certificate-list input {
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
  margin-top: 2px;
  accent-color: #2f746b;
}

.terms-check a,
.login-switch button {
  color: #2f746b;
  font-weight: 650;
  text-underline-offset: 3px;
}

.inline-error {
  margin: 7px 0 0;
  color: #9f352b;
  font-size: 0.8rem;
}

.submit-error {
  margin: 18px 0 0;
  padding: 10px 12px;
  border-left: 3px solid var(--color-cinnabar, #b64738);
  border-radius: 0 8px 8px 0;
  background: var(--color-danger-soft, #f8e9e5);
  font-size: 0.84rem;
  line-height: 1.5;
}

.level-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.level-grid label > span {
  display: grid;
  min-height: 62px;
  gap: 2px;
  border: 1px solid #d1d8d5;
  border-radius: 10px;
  padding: 10px 12px;
  background: #fffdf7;
}

.textarea-field {
  display: grid;
  gap: 7px;
  color: #173a40;
  font-size: 0.875rem;
  font-weight: 650;
}

.textarea-field textarea {
  min-height: 104px;
  resize: vertical;
  border: 1px solid #c9d2cf;
  border-radius: 10px;
  padding: 12px 14px;
  color: #102a2f;
  background: #fffdf7;
  font: inherit;
  font-weight: 400;
  line-height: 1.55;
}

.textarea-field small {
  justify-self: end;
  color: var(--color-ink-muted, #435658);
  font-weight: 400;
}

.certificate-fieldset > p {
  margin: -3px 0 14px;
  color: var(--color-ink-muted, #435658);
  font-size: 0.8rem;
  line-height: 1.55;
}

.certificate-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.certificate-list label {
  min-height: 52px;
  align-items: center;
  border: 1px solid #d1d8d5;
  border-radius: 10px;
  padding: 9px 11px;
  background: #fffdf7;
}

.review-note {
  margin-top: 20px;
  border-color: rgba(184, 138, 59, 0.35);
  color: #614d28;
  background: #fbf5e8;
}

.review-note strong {
  display: block;
  margin-bottom: 3px;
  color: #614d28;
}

.review-mark {
  border-radius: 8px;
  background: #b88a3b;
  font-family: Georgia, 'Noto Serif SC', serif;
}

.wizard-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 28px;
}

.next-button {
  min-width: 148px;
}

.login-switch {
  margin: 24px 0 0;
  color: var(--color-ink-muted, #435658);
  text-align: center;
  font-size: 0.88rem;
}

.login-switch button {
  min-height: 44px;
  border: 0;
  padding-inline: 5px;
  background: transparent;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.step-shift-enter-active,
.step-shift-leave-active {
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.step-shift-enter-from {
  opacity: 0;
  transform: translateX(10px);
}

.step-shift-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}

@media (max-width: 640px) {
  .password-grid,
  .profile-grid,
  .registration-role-grid,
  .level-grid,
  .certificate-list {
    grid-template-columns: 1fr;
  }

  .stepper li b {
    font-size: 0.75rem;
  }

  .wizard-actions :deep(.app-button) {
    flex: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .step-shift-enter-active,
  .step-shift-leave-active {
    transition: none;
  }
}
</style>
