import { createI18n } from 'vue-i18n'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  getDigitalHumanScenarios,
  LOCAL_PERSONAS,
  LOCAL_SCENARIOS,
  sendDigitalHumanTurn
} from '@/api/digitalHuman'
import DigitalHumanStudio from './DigitalHumanStudio.vue'

vi.mock('@/api/digitalHuman', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    getDigitalHumanScenarios: vi.fn(),
    sendDigitalHumanTurn: vi.fn()
  }
})

function createTestI18n(locale = 'en') {
  return createI18n({
    legacy: false,
    locale,
    fallbackLocale: 'en',
    messages: { en: {}, zh: {} }
  })
}

describe('DigitalHumanStudio', () => {
  beforeEach(() => {
    vi.mocked(getDigitalHumanScenarios).mockResolvedValue({
      scenarios: LOCAL_SCENARIOS,
      personas: LOCAL_PERSONAS
    })
    vi.mocked(sendDigitalHumanTurn).mockResolvedValue({
      provider: 'local',
      scenarioId: 'daily-cafe',
      reply: {
        hanzi: '好的，一杯热乌龙茶，少糖！',
        pinyin: 'Hǎo de, yì bēi rè wūlóngchá, shǎo táng!',
        english: 'Sure, one cup of hot oolong tea with less sugar!',
        toneMarkers: ['wūlóngchá (1-2-2)', 'shǎo táng (3-2)']
      },
      avatarState: {
        mood: 'encouraging',
        gesture: 'nod',
        speakingRate: 0.88,
        visemeSequence: ['a', 'o', 'e', 'i']
      },
      coaching: {
        pinyin: 'Hǎo de, yì bēi rè wūlóngchá, shǎo táng!',
        grammarNote: {
          zh: '用“少糖”表达减少糖分。',
          en: 'Use “少糖” to ask for less sugar.'
        },
        pronunciationTip: {
          zh: '“茶”读二声上扬。',
          en: 'Keep “chá” rising cleanly on the 2nd tone.'
        },
        culturalNote: {
          zh: '点单常说“谢谢”。',
          en: 'Closing an order with “谢谢” is warm and natural.'
        },
        vocabulary: [
          { hanzi: '乌龙茶', pinyin: 'wūlóngchá', meaning: 'oolong tea' }
        ],
        suggestedReplies: [
          {
            hanzi: '谢谢，请问一共多少钱？',
            pinyin: 'Xièxie, qǐngwèn yígòng duōshao qián?',
            english: 'Thanks, how much is it in total?'
          }
        ],
        matchedKeywords: ['乌龙茶'],
        turnNumber: 1
      },
      recommendations: {
        teachers: [
          {
            id: '11111111-1111-4111-8111-111111111003',
            displayName: '苏明月 · Su Mingyue',
            title: 'Beginner Pinyin & Survival Mandarin Specialist',
            rating: 4.92
          }
        ],
        courses: [
          {
            id: '22222222-2222-4222-8222-222222222002',
            title: '生活汉语入门：衣食住行 · Everyday Survival Mandarin',
            level: 'beginner',
            category: '生活口语',
            hskLevel: 'HSK 1'
          }
        ]
      }
    })
  })

  it('renders scenarios, starter turn, avatar, and graceful mic notice', async () => {
    const wrapper = mount(DigitalHumanStudio, {
      global: {
        plugins: [createTestI18n('en')]
      }
    })

    await flushPromises()

    expect(wrapper.findAll('.dh-scenario-pill')).toHaveLength(6)
    expect(wrapper.find('.dh-avatar').attributes('data-state')).toBe('ready')
    expect(wrapper.find('.dh-avatar').attributes('data-viseme')).toBe('rest')
    expect(wrapper.text()).toContain('Daily Tea & Café Ordering')
    expect(wrapper.text()).toContain('你好，欢迎光临！')
    expect(wrapper.find('.dh-mic-notice').exists()).toBe(true)
  })

  it('switches scenarios, updates coaching inspector tabs, and submits turns via Use & Speak', async () => {
    const wrapper = mount(DigitalHumanStudio, {
      global: {
        plugins: [createTestI18n('en')]
      }
    })

    await flushPromises()

    // Switch to business-briefing scenario
    const pills = wrapper.findAll('.dh-scenario-pill')
    await pills[2].trigger('click')
    expect(wrapper.text()).toContain('各位好，感谢今天抽空参会')

    // Click Use & Speak on first suggested reply
    await wrapper.find('.dh-chip-btn--primary').trigger('click')
    await flushPromises()

    expect(sendDigitalHumanTurn).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain('好的，一杯热乌龙茶，少糖！')

    // Switch coaching tabs
    const tabs = wrapper.findAll('[role="tab"]')
    await tabs[1].trigger('click')
    expect(wrapper.text()).toContain('Keep “chá” rising cleanly')

    await tabs[2].trigger('click')
    expect(wrapper.text()).toContain('Closing an order with “谢谢”')

    await tabs[3].trigger('click')
    expect(wrapper.text()).toContain('乌龙茶')
  })

  it('submits typed message and toggles pinyin, english gloss, and tone guide', async () => {
    const wrapper = mount(DigitalHumanStudio, {
      global: {
        plugins: [createTestI18n('en')]
      }
    })

    await flushPromises()

    // Toggle pinyin off & back on
    const pinyinBtn = wrapper
      .findAll('.dh-toolbar button')
      .find((b) => b.text().includes('Pinyin:'))
    await pinyinBtn.trigger('click')
    expect(wrapper.find('.dh-turn__pinyin').exists()).toBe(false)
    await pinyinBtn.trigger('click')
    expect(wrapper.find('.dh-turn__pinyin').exists()).toBe(true)

    // Open tone guide
    const toneBtn = wrapper
      .findAll('.dh-toolbar button')
      .find((b) => b.text().includes('Tone guide'))
    await toneBtn.trigger('click')
    expect(wrapper.find('.dh-tone-guide').exists()).toBe(true)
    expect(wrapper.findAll('.dh-tone-card')).toHaveLength(5)

    // Type and submit
    const textarea = wrapper.find('textarea.dh-composer__input')
    await textarea.setValue('我要一杯热乌龙茶')
    await wrapper.find('form.dh-composer').trigger('submit.prevent')
    await flushPromises()

    expect(sendDigitalHumanTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        message: '我要一杯热乌龙茶',
        scenarioId: 'daily-cafe'
      })
    )
    expect(wrapper.text()).toContain('我要一杯热乌龙茶')
  })

  it('emits selectTeacher and selectCourse and supports Chinese locale', async () => {
    const wrapper = mount(DigitalHumanStudio, {
      global: {
        plugins: [createTestI18n('zh')]
      }
    })

    await flushPromises()

    expect(wrapper.text()).toContain('与小雅老师实时对话练习')
    expect(wrapper.text()).toContain('茶室与咖啡馆点单')

    const cards = wrapper.findAll('.dh-rec-card')
    expect(cards.length).toBeGreaterThanOrEqual(2)

    await cards[0].trigger('click')
    expect(wrapper.emitted('selectTeacher')).toBeTruthy()
    expect(wrapper.emitted('selectTeacher')[0][0]).toMatchObject({
      id: '11111111-1111-4111-8111-111111111003'
    })

    const courseCard = wrapper
      .findAll('.dh-rec-card')
      .find((c) => c.attributes('href')?.startsWith('/courses/'))
    await courseCard.trigger('click')
    expect(wrapper.emitted('selectCourse')).toBeTruthy()
  })
})
