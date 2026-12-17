import ElementPlus from 'element-plus'
import { createI18n } from 'vue-i18n'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  getNotifications,
  readAllNotifications,
  readNotification
} from '@/api/platform'
import { loadLocaleMessages } from '@/i18n'
import NotificationCenter from './NotificationCenter.vue'

const pushMock = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock })
}))

vi.mock('@/api/platform', () => ({
  getNotifications: vi.fn(),
  readAllNotifications: vi.fn(),
  readNotification: vi.fn()
}))

const allNotificationTypes = [
  {
    type: 'appointment.requested',
    zhTitle: '收到新的预约请求',
    zhBody: '有学生发起了新的约课申请，请及时处理。',
    payload: {}
  },
  {
    type: 'appointment.accepted',
    zhTitle: '预约已被老师确认',
    zhBody: '你的课程预约已确认，请按时进入课堂。',
    payload: {}
  },
  {
    type: 'appointment.rejected',
    zhTitle: '预约未通过确认',
    zhBody: '老师暂无法安排该时段，可改选其他时间。',
    payload: {}
  },
  {
    type: 'appointment.cancelled',
    zhTitle: '课程预约已取消',
    zhBody: '该预约已被取消。',
    payload: {}
  },
  {
    type: 'appointment.completed',
    zhTitle: '课堂已完成',
    zhBody: '本节课程已确认完成，欢迎继续复盘学习。',
    payload: {}
  },
  {
    type: 'course.submitted',
    zhTitle: '课程已提交审核',
    zhBody: '有新的课程等待管理员审核。',
    payload: {}
  },
  {
    type: 'course.approved',
    zhTitle: '课程审核已通过',
    zhBody: '你的课程已发布到公开目录。',
    payload: {}
  },
  {
    type: 'course.rejected',
    zhTitle: '课程需要修改',
    zhBody: '管理员退回了课程，请查看审核意见后修改提交。',
    payload: {}
  },
  {
    type: 'teacher.verification.approved',
    zhTitle: '教师认证已通过',
    zhBody: '你的教师资质已核验通过，现已展示在教师目录中。',
    payload: {}
  },
  {
    type: 'teacher.verification.revoked',
    zhTitle: '教师认证状态已调整',
    zhBody: '你的教师认证暂转为待核验，请查看反馈。',
    payload: {}
  },
  {
    type: 'assignment.submitted',
    zhTitle: '收到新的作业提交',
    zhBody: '学生提交了作业《Unit 1 Homework》，点击查看并批阅。',
    payload: { assignmentTitle: 'Unit 1 Homework' }
  },
  {
    type: 'submission.graded',
    zhTitle: '作业已批阅',
    zhBody: '作业《Unit 1 Homework》已批阅，得分 92/100。',
    payload: {
      assignmentTitle: 'Unit 1 Homework',
      score: 92,
      maxScore: 100
    }
  },
  {
    type: 'teacher.verification_requested',
    zhTitle: '收到教师认证审核请求',
    zhBody: 'Li Mei提交或更新了教师资质信息，等待审核。',
    payload: { teacherName: 'Li Mei' }
  }
]

function makeFixtureItems() {
  return allNotificationTypes.map((entry, index) => ({
    id: `00000000-0000-4000-8000-0000000009${String(index + 1).padStart(2, '0')}`,
    type: entry.type,
    title: entry.zhTitle,
    body: entry.zhBody,
    payload: entry.payload,
    link: '/student/home',
    isRead: index % 2 === 1,
    createdAt: '2026-08-10T09:30:00.000Z'
  }))
}

async function mountNotificationCenter(locale) {
  const messages = {
    [locale]: await loadLocaleMessages(locale)
  }
  const i18n = createI18n({
    legacy: false,
    locale,
    fallbackLocale: 'en',
    messages
  })

  getNotifications.mockResolvedValue({
    items: makeFixtureItems(),
    unread: 7,
    pagination: { page: 1, pageSize: 12, total: 13, totalPages: 2 }
  })
  readNotification.mockResolvedValue({ isRead: true })
  readAllNotifications.mockResolvedValue({ updated: 7 })

  const wrapper = mount(NotificationCenter, {
    global: {
      plugins: [i18n, ElementPlus]
    }
  })

  await flushPromises()
  return wrapper
}

describe('NotificationCenter bilingual rendering', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders all 13 notification types cleanly in English with zero raw Chinese leakage', async () => {
    const wrapper = await mountNotificationCenter('en')

    const cards = wrapper.findAll('article.notice-item')
    expect(cards).toHaveLength(13)

    for (const card of cards) {
      const text = card.text()
      expect(text.trim().length).toBeGreaterThan(0)
      expect(text).not.toMatch(/[\u3400-\u9fff]/u)
      expect(text).not.toContain('accountOperations.')
    }

    const fullText = wrapper.text()
    expect(fullText).toContain('New assignment submission')
    expect(fullText).toContain('Unit 1 Homework')
    expect(fullText).toContain('Assignment graded')
    expect(fullText).toContain('92/100')
    expect(fullText).toContain('Teacher verification requested')
    expect(fullText).toContain('Li Mei')
  })

  it('renders all 13 notification types cleanly in Chinese without uninterpolated keys', async () => {
    const wrapper = await mountNotificationCenter('zh')

    const cards = wrapper.findAll('article.notice-item')
    expect(cards).toHaveLength(13)

    for (const card of cards) {
      const text = card.text()
      expect(text.trim().length).toBeGreaterThan(0)
      expect(text).not.toContain('accountOperations.')
      expect(text).not.toMatch(/\{[a-zA-Z0-9_]+\}/)
    }

    const fullText = wrapper.text()
    expect(fullText).toContain('有新的作业提交')
    expect(fullText).toContain('作业《Unit 1 Homework》已批阅，得分 92/100。')
    expect(fullText).toContain('收到教师认证审核请求')
    expect(fullText).toContain('Li Mei提交或更新了教师资质信息，等待审核。')
  })
})
