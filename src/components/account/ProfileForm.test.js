import ElementPlus from 'element-plus'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getProfile, updateProfile } from '@/api/platform'
import { loadLocaleMessages } from '@/i18n'
import { useUserStore } from '@/stores'
import ProfileForm from './ProfileForm.vue'

vi.mock('@/api/platform', () => ({
  deleteFile: vi.fn(),
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  uploadFile: vi.fn()
}))

const teacherProfileFixture = {
  id: '00000000-0000-4000-8000-000000000002',
  role: 'teacher',
  email: 'teacher@example.com',
  displayName: '林老师',
  avatarUrl: '',
  country: '中国',
  region: '上海',
  age: 30,
  chineseLevel: null,
  bio: '专注于国际中文情景表达训练。',
  teacherProfile: {
    school: '国际中文学院',
    title: '高级讲师',
    experienceYears: 6,
    hourlyRateCents: 18000,
    specialties: ['生活口语', '商务汉语', 'HSK 备考'],
    certificates: ['国际中文教师证书'],
    teachingStyle: ['情景互动', '纠音细致'],
    languages: ['中文', '英语'],
    verifiedAt: '2026-01-01T00:00:00.000Z'
  }
}

async function mountProfileForm(
  locale = 'zh',
  fixture = teacherProfileFixture
) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const userStore = useUserStore(pinia)
  userStore.setSession(structuredClone(fixture))

  const messages = {
    [locale]: await loadLocaleMessages(locale)
  }

  const i18n = createI18n({
    legacy: false,
    locale,
    fallbackLocale: 'en',
    messages
  })

  getProfile.mockResolvedValue(structuredClone(fixture))
  updateProfile.mockImplementation(async (payload) => ({
    ...structuredClone(fixture),
    ...payload,
    teacherProfile: fixture.teacherProfile
      ? {
          ...fixture.teacherProfile,
          ...payload.teacherProfile
        }
      : undefined
  }))

  const wrapper = mount(ProfileForm, {
    global: {
      plugins: [pinia, i18n, ElementPlus]
    }
  })

  await flushPromises()
  return { wrapper, userStore }
}

const studentProfileFixture = {
  id: '00000000-0000-4000-8000-000000000001',
  role: 'student',
  email: 'student@example.com',
  displayName: 'Alex Morgan',
  avatarUrl: '',
  country: 'Canada',
  region: 'Toronto',
  age: 24,
  chineseLevel: 'HSK 3',
  bio: 'Learning Chinese for daily life.'
}

const adminProfileFixture = {
  id: '00000000-0000-4000-8000-000000000003',
  role: 'administrator',
  email: 'admin@example.com',
  displayName: 'Platform Admin',
  avatarUrl: '',
  country: 'China',
  region: 'Beijing',
  age: 35,
  chineseLevel: '母语',
  bio: 'Platform governance.'
}

describe('ProfileForm tag joining and splitting', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('joins Chinese tags with enumeration comma (、) and never corrupts to ?', async () => {
    const { wrapper } = await mountProfileForm('zh')

    const inputs = wrapper.findAll('input.el-input__inner')
    const values = inputs.map((input) => input.element.value)

    expect(values).toContain('生活口语、商务汉语、HSK 备考')
    expect(values).toContain('情景互动、纠音细致')
    expect(values).toContain('中文、英语')
    for (const value of values) {
      expect(value).not.toContain('?')
    }
  })

  it('splits mixed Chinese and English delimiters cleanly on Chinese save without ? corruption', async () => {
    const { wrapper } = await mountProfileForm('zh')

    const specialtiesInput = wrapper
      .findAll('input.el-input__inner')
      .find((input) => input.element.value === '生活口语、商务汉语、HSK 备考')
    expect(specialtiesInput).toBeTruthy()

    await specialtiesInput.setValue('语法精讲、旅游中文，商务汉语, 语法精讲')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(updateProfile).toHaveBeenCalledTimes(1)
    const sent = updateProfile.mock.calls[0][0]
    expect(sent.teacherProfile.specialties).toEqual([
      '语法精讲',
      '旅游中文',
      '商务汉语'
    ])
    expect(sent.teacherProfile.teachingStyle).toEqual(['情景互动', '纠音细致'])
    expect(sent.teacherProfile.languages).toEqual(['中文', '英语'])
    expect(specialtiesInput.element.value).toBe('语法精讲、旅游中文、商务汉语')
  })

  it('joins and round-trips English tags with ", "', async () => {
    const { wrapper } = await mountProfileForm('en')

    const specialtiesInput = wrapper
      .findAll('input.el-input__inner')
      .find((input) => input.element.value === '生活口语, 商务汉语, HSK 备考')
    expect(specialtiesInput).toBeTruthy()

    await specialtiesInput.setValue('Conversation, Business, Travel, Business')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(updateProfile).toHaveBeenCalledTimes(1)
    const sent = updateProfile.mock.calls[0][0]
    expect(sent.teacherProfile.specialties).toEqual([
      'Conversation',
      'Business',
      'Travel'
    ])
    expect(specialtiesInput.element.value).toBe(
      'Conversation, Business, Travel'
    )
  })
})

describe('ProfileForm verification reset & chineseLevel normalization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays verification-reset-banner when PATCH /me returns verificationReset: true and hides it for cosmetic saves', async () => {
    const { wrapper, userStore } = await mountProfileForm('en')

    expect(
      wrapper.find('[data-testid="verification-reset-banner"]').exists()
    ).toBe(false)

    // Cosmetic save without verification reset
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(
      wrapper.find('[data-testid="verification-reset-banner"]').exists()
    ).toBe(false)

    // Credential change returning verificationReset: true
    updateProfile.mockResolvedValueOnce({
      ...structuredClone(teacherProfileFixture),
      verificationReset: true,
      teacherProfile: {
        ...teacherProfileFixture.teacherProfile,
        school: 'Updated Academy',
        verifiedAt: null
      }
    })

    const schoolInput = wrapper
      .findAll('input.el-input__inner')
      .find((input) => input.element.value === '国际中文学院')
    expect(schoolInput).toBeTruthy()
    await schoolInput.setValue('Updated Academy')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const banner = wrapper.find('[data-testid="verification-reset-banner"]')
    expect(banner.exists()).toBe(true)
    expect(banner.text()).toContain('re-review')
    expect(userStore.profile.teacherProfile.verifiedAt).toBeNull()
  })

  it('normalizes legacy student chineseLevel "HSK 3" to "HSK3" and "母语" to "native"', async () => {
    const { wrapper } = await mountProfileForm('en', studentProfileFixture)

    expect(wrapper.find('.el-select').exists()).toBe(true)

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(updateProfile).toHaveBeenCalledTimes(1)
    expect(updateProfile.mock.calls[0][0].chineseLevel).toBe('HSK3')

    getProfile.mockResolvedValueOnce({
      ...studentProfileFixture,
      chineseLevel: '母语'
    })
    const { wrapper: nativeWrapper } = await mountProfileForm('zh', {
      ...studentProfileFixture,
      chineseLevel: '母语'
    })
    await nativeWrapper.get('form').trigger('submit')
    await flushPromises()
    expect(updateProfile.mock.calls[1][0].chineseLevel).toBe('native')
  })

  it('hides student-only chineseLevel for teachers and administrators and omits it from PATCH payload', async () => {
    const { wrapper: teacherWrapper } = await mountProfileForm(
      'en',
      teacherProfileFixture
    )
    expect(teacherWrapper.find('.el-select').exists()).toBe(false)
    await teacherWrapper.get('form').trigger('submit')
    await flushPromises()
    expect(updateProfile.mock.calls[0][0]).not.toHaveProperty('chineseLevel')

    const { wrapper: adminWrapper } = await mountProfileForm(
      'en',
      adminProfileFixture
    )
    expect(adminWrapper.find('.el-select').exists()).toBe(false)
    await adminWrapper.get('form').trigger('submit')
    await flushPromises()
    expect(updateProfile.mock.calls[1][0]).not.toHaveProperty('chineseLevel')
  })
})
