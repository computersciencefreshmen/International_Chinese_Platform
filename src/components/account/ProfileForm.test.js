import ElementPlus from 'element-plus'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getProfile, updateProfile } from '@/api/platform'
import { messages } from '@/i18n'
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

async function mountProfileForm(locale = 'zh') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const userStore = useUserStore(pinia)
  userStore.setSession(teacherProfileFixture)

  const i18n = createI18n({
    legacy: false,
    locale,
    fallbackLocale: 'en',
    messages
  })

  getProfile.mockResolvedValue(structuredClone(teacherProfileFixture))
  updateProfile.mockImplementation(async (payload) => ({
    ...teacherProfileFixture,
    ...payload,
    teacherProfile: {
      ...teacherProfileFixture.teacherProfile,
      ...payload.teacherProfile
    }
  }))

  const wrapper = mount(ProfileForm, {
    global: {
      plugins: [pinia, i18n, ElementPlus]
    }
  })

  await flushPromises()
  return wrapper
}

describe('ProfileForm tag joining and splitting', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('joins Chinese tags with enumeration comma (、) and never corrupts to ?', async () => {
    const wrapper = await mountProfileForm('zh')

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
    const wrapper = await mountProfileForm('zh')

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
    const wrapper = await mountProfileForm('en')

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
