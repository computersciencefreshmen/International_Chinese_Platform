import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent, effectScope } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  deriveVisemeSequence,
  generateLocalDigitalHumanResponse,
  sendDigitalHumanTurn
} from '@/api/digitalHuman'
import { usePublicDirectory } from '@/components/public/usePublicDirectory'
import { useDigitalHumanSpeech } from '@/composables/useDigitalHumanSpeech'
import enBase from '@/i18n/locales/en.json'
import zhBase from '@/i18n/locales/zh.json'
import request from '@/utils/request'
import {
  SIMULATED_COURSES,
  SIMULATED_TEACHERS
} from '../../../server/data/simulated-catalog.js'
import DigitalHumanAvatar from './DigitalHumanAvatar.vue'
import DigitalHumanStudio from './DigitalHumanStudio.vue'

vi.mock('@/utils/request', () => ({
  default: vi.fn()
}))

function createTestI18n(locale = 'en') {
  return createI18n({
    legacy: false,
    locale,
    fallbackLocale: 'en',
    messages: { en: enBase, zh: zhBase }
  })
}

function createDeferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function mockRequestOfflineFallback() {
  vi.mocked(request).mockImplementation(async () => {
    throw new Error('Network offline in test')
  })
}

describe('DigitalHumanChallenger: Studio & local fallback edge probes', () => {
  const originalSpeechSynthesis = window.speechSynthesis
  const originalUtterance = window.SpeechSynthesisUtterance

  beforeEach(() => {
    vi.useFakeTimers()
    delete window.speechSynthesis
    delete window.SpeechSynthesisUtterance
    mockRequestOfflineFallback()
  })

  afterEach(() => {
    vi.useRealTimers()
    if (originalSpeechSynthesis !== undefined) {
      window.speechSynthesis = originalSpeechSynthesis
    } else {
      delete window.speechSynthesis
    }
    if (originalUtterance !== undefined) {
      window.SpeechSynthesisUtterance = originalUtterance
    } else {
      delete window.SpeechSynthesisUtterance
    }
  })

  it('rejects whitespace-only input in Studio and safely handles whitespace, 2000-char, and XSS payloads', async () => {
    const wrapper = mount(DigitalHumanStudio, {
      global: { plugins: [createTestI18n('en')] }
    })
    await flushPromises()

    const textarea = wrapper.find('textarea.dh-composer__input')
    const sendBtn = wrapper.find('button.dh-composer__send')

    // Whitespace-only must keep submit disabled and not call API
    await textarea.setValue('   \t\n  ')
    expect(sendBtn.attributes('disabled')).toBeDefined()
    await wrapper.find('form.dh-composer').trigger('submit.prevent')
    await flushPromises()

    const respondCallsAfterWhitespace = vi
      .mocked(request)
      .mock.calls.filter((c) => c[0]?.url === '/digital-human/respond')
    expect(respondCallsAfterWhitespace).toHaveLength(0)

    // XSS payload must render as escaped text with zero injected <img> elements
    const xssPayload = '<img src=x onerror=alert(1)>'
    await textarea.setValue(xssPayload)
    await wrapper.find('form.dh-composer').trigger('submit.prevent')
    await flushPromises()

    expect(wrapper.findAll('.dh-feed img')).toHaveLength(0)
    expect(wrapper.find('.dh-turn--student .dh-turn__hanzi').text()).toBe(
      xssPayload
    )

    // Local fallback handles whitespace, 2000-char, and XSS payloads deterministically
    const longInput = '中'.repeat(2000)
    for (const msg of ['   \n\t ', longInput, xssPayload]) {
      const localRes = await sendDigitalHumanTurn({
        scenarioId: 'daily-cafe',
        message: msg,
        locale: 'en'
      })
      expect(localRes.provider).toBe('local')
      expect(localRes.reply.hanzi.length).toBeGreaterThan(0)
      expect(localRes.avatarState.visemeSequence.length).toBeLessThanOrEqual(18)
    }

    const directLocal = generateLocalDigitalHumanResponse({
      scenarioId: 'course-concierge',
      message: `${xssPayload} ${'a'.repeat(2000)}`
    })
    expect(directLocal.recommendations.teachers.length).toBeGreaterThan(0)
    expect(directLocal.recommendations.courses.length).toBeGreaterThan(0)
    expect(deriveVisemeSequence(longInput)).toHaveLength(18)

    wrapper.unmount()
  })

  it('cancels speech cleanly when switching scenarios rapidly mid-speech', async () => {
    const cancelMock = vi.fn()
    const speakMock = vi.fn()
    window.speechSynthesis = {
      cancel: cancelMock,
      speak: speakMock,
      getVoices: () => []
    }
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text
      }
    }

    const wrapper = mount(DigitalHumanStudio, {
      global: { plugins: [createTestI18n('en')] }
    })
    await flushPromises()

    const textarea = wrapper.find('textarea.dh-composer__input')
    await textarea.setValue('请问有乌龙茶吗？')
    await wrapper.find('form.dh-composer').trigger('submit.prevent')
    await flushPromises()

    // Now speaking
    expect(wrapper.find('.dh-avatar').attributes('data-state')).toBe('speaking')
    expect(speakMock).toHaveBeenCalledTimes(1)

    // Rapidly switch across scenarios mid-speech
    const pills = wrapper.findAll('.dh-scenario-pill')
    await pills[1].trigger('click')
    await pills[2].trigger('click')
    await pills[4].trigger('click')

    expect(cancelMock).toHaveBeenCalled()
    expect(wrapper.find('.dh-avatar').attributes('data-state')).toBe('ready')
    expect(wrapper.find('.dh-avatar').attributes('data-viseme')).toBe('rest')
    expect(wrapper.text()).toContain('凤凰单丛')

    vi.advanceTimersByTime(10000)
    expect(wrapper.find('.dh-avatar').attributes('data-state')).toBe('ready')
    expect(vi.getTimerCount()).toBe(0)

    wrapper.unmount()
  })

  it('REGRESSION: prevents duplicate submissions on rapid same-tick double-click of Use & Speak', async () => {
    const respondDeferred = createDeferred()
    vi.mocked(request).mockImplementation(async (cfg) => {
      if (cfg.url === '/digital-human/scenarios') {
        return { data: { data: {} } }
      }
      if (cfg.url === '/digital-human/respond') {
        return respondDeferred.promise
      }
      throw new Error('Unexpected request')
    })

    const wrapper = mount(DigitalHumanStudio, {
      global: { plugins: [createTestI18n('en')] }
    })
    await flushPromises()

    const useAndSpeakBtn = wrapper.find('.dh-chip-btn--primary')
    // Double-click in the same frame before nextTick/scrollFeed finishes
    const click1 = useAndSpeakBtn.trigger('click')
    const click2 = useAndSpeakBtn.trigger('click')
    await Promise.all([click1, click2])

    const respondCalls = vi
      .mocked(request)
      .mock.calls.filter((c) => c[0]?.url === '/digital-human/respond')
    expect(respondCalls).toHaveLength(1)
    expect(wrapper.findAll('.dh-turn--student')).toHaveLength(1)

    respondDeferred.resolve({
      data: {
        data: generateLocalDigitalHumanResponse({
          scenarioId: 'daily-cafe',
          message: '你好'
        })
      }
    })
    await flushPromises()
    wrapper.unmount()
  })

  it('REGRESSION: ignores stale in-flight turn response after switching scenario', async () => {
    const respondDeferred = createDeferred()
    vi.mocked(request).mockImplementation(async (cfg) => {
      if (cfg.url === '/digital-human/scenarios') {
        return { data: { data: {} } }
      }
      if (cfg.url === '/digital-human/respond') {
        return respondDeferred.promise
      }
      throw new Error('Unexpected request')
    })

    const wrapper = mount(DigitalHumanStudio, {
      global: { plugins: [createTestI18n('en')] }
    })
    await flushPromises()

    // Submit in scenario 0 (daily-cafe)
    const textarea = wrapper.find('textarea.dh-composer__input')
    await textarea.setValue('我想喝热乌龙茶')
    await wrapper.find('form.dh-composer').trigger('submit.prevent')

    // Switch to scenario 2 (business-briefing) while request is still in-flight
    const pills = wrapper.findAll('.dh-scenario-pill')
    await pills[2].trigger('click')
    expect(wrapper.text()).toContain('各位好，感谢今天抽空参会')

    // Now the stale daily-cafe turn resolves
    respondDeferred.resolve({
      data: {
        data: {
          provider: 'local',
          scenarioId: 'daily-cafe',
          reply: {
            hanzi: 'STALE_CAFE_REPLY_SHOULD_NOT_APPEAR',
            pinyin: 'stale',
            english: 'stale cafe reply',
            toneMarkers: []
          },
          avatarState: {
            mood: 'encouraging',
            gesture: 'nod',
            speakingRate: 0.88,
            visemeSequence: ['a', 'o']
          },
          coaching: {
            pinyin: 'stale',
            grammarNote: { zh: 'stale', en: 'STALE_COACHING' },
            pronunciationTip: { zh: 'stale', en: 'stale' },
            culturalNote: { zh: 'stale', en: 'stale' },
            vocabulary: [],
            suggestedReplies: []
          }
        }
      }
    })
    await flushPromises()

    expect(wrapper.text()).not.toContain('STALE_CAFE_REPLY_SHOULD_NOT_APPEAR')
    expect(wrapper.text()).not.toContain('STALE_COACHING')
    expect(wrapper.findAll('.dh-turn')).toHaveLength(1)
    expect(wrapper.find('.dh-avatar').attributes('data-state')).toBe('ready')

    wrapper.unmount()
  })

  it('REGRESSION: does not start leaked TTS timers when unmounted while turn request is in-flight', async () => {
    const respondDeferred = createDeferred()
    vi.mocked(request).mockImplementation(async (cfg) => {
      if (cfg.url === '/digital-human/scenarios') {
        return { data: { data: {} } }
      }
      if (cfg.url === '/digital-human/respond') {
        return respondDeferred.promise
      }
      throw new Error('Unexpected request')
    })

    const wrapper = mount(DigitalHumanStudio, {
      global: { plugins: [createTestI18n('en')] }
    })
    await flushPromises()

    await wrapper.find('textarea.dh-composer__input').setValue('你好')
    await wrapper.find('form.dh-composer').trigger('submit.prevent')

    // Unmount before response settles
    wrapper.unmount()

    respondDeferred.resolve({
      data: {
        data: generateLocalDigitalHumanResponse({
          scenarioId: 'daily-cafe',
          message: '你好'
        })
      }
    })
    await flushPromises()

    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('DigitalHumanChallenger: useDigitalHumanSpeech failure & lifecycle probes', () => {
  const originalSpeechSynthesis = window.speechSynthesis
  const originalUtterance = window.SpeechSynthesisUtterance

  beforeEach(() => {
    vi.useFakeTimers()
    delete window.speechSynthesis
    delete window.SpeechSynthesisUtterance
  })

  afterEach(() => {
    vi.useRealTimers()
    if (originalSpeechSynthesis !== undefined) {
      window.speechSynthesis = originalSpeechSynthesis
    } else {
      delete window.speechSynthesis
    }
    if (originalUtterance !== undefined) {
      window.SpeechSynthesisUtterance = originalUtterance
    } else {
      delete window.SpeechSynthesisUtterance
    }
  })

  it('falls back cleanly when speechSynthesis.speak and cancel throw synchronously', () => {
    window.speechSynthesis = {
      cancel: () => {
        throw new Error('cancel blocked')
      },
      speak: () => {
        throw new Error('speak blocked')
      },
      getVoices: () => []
    }
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text
      }
    }

    const onEnd = vi.fn()
    const scope = effectScope()
    const speech = scope.run(() => useDigitalHumanSpeech({ onEnd }))

    expect(speech.speak('你好，乌龙茶')).toBe(true)
    expect(speech.isSpeaking.value).toBe(true)

    vi.advanceTimersByTime(5500)
    expect(speech.isSpeaking.value).toBe(false)
    expect(speech.currentViseme.value).toBe('rest')
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)

    scope.stop()
  })

  it('settles cleanly when speechSynthesis lacks onboundary and returns empty voices', () => {
    let utt = null
    window.speechSynthesis = {
      cancel: vi.fn(),
      getVoices: () => [],
      speak: vi.fn((u) => {
        utt = u
      })
    }
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text
      }
    }

    const scope = effectScope()
    const speech = scope.run(() => useDigitalHumanSpeech())

    speech.speak('请坐，喝杯茶')
    expect(speech.isSpeaking.value).toBe(true)

    // Native starts, never emits onboundary, never emits onend (hung browser TTS)
    utt.onstart?.()
    vi.advanceTimersByTime(9000)

    expect(speech.isSpeaking.value).toBe(false)
    expect(speech.currentViseme.value).toBe('rest')
    expect(vi.getTimerCount()).toBe(0)

    scope.stop()
  })

  it('clears all timers and cancels synthesis when scope disposes mid-utterance', () => {
    const cancelMock = vi.fn()
    window.speechSynthesis = {
      cancel: cancelMock,
      getVoices: () => [],
      speak: vi.fn()
    }
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text
      }
    }

    const onEnd = vi.fn()
    const scope = effectScope()
    const speech = scope.run(() => useDigitalHumanSpeech({ onEnd }))

    speech.speak('正在讲解中')
    expect(speech.isSpeaking.value).toBe(true)
    expect(vi.getTimerCount()).toBeGreaterThan(0)

    scope.stop()

    expect(cancelMock).toHaveBeenCalled()
    expect(speech.isSpeaking.value).toBe(false)
    expect(speech.currentViseme.value).toBe('rest')
    expect(vi.getTimerCount()).toBe(0)

    vi.advanceTimersByTime(10000)
    expect(onEnd).not.toHaveBeenCalled()
  })
})

describe('DigitalHumanChallenger: DigitalHumanAvatar state, viseme & persona probes', () => {
  const states = ['ready', 'listening', 'thinking', 'speaking', 'encouraging']
  const visemes = ['rest', 'a', 'o', 'e', 'i', 'u', 'closed', 'unknown-xyz']

  it.each(states)(
    'renders state "%s" cleanly without persona prop in en and zh',
    (state) => {
      for (const locale of ['en', 'zh']) {
        const wrapper = mount(DigitalHumanAvatar, {
          props: { state },
          global: { plugins: [createTestI18n(locale)] }
        })
        expect(wrapper.find('.dh-avatar').attributes('data-state')).toBe(state)
        expect(wrapper.find('.dh-avatar__name').text()).toBe(
          locale === 'zh' ? '小雅老师' : 'Teacher Xiaoya'
        )
        expect(wrapper.find('.dh-avatar__role').text().length).toBeGreaterThan(
          0
        )
        expect(wrapper.find('.dh-avatar__waveform').exists()).toBe(
          state === 'speaking' || state === 'listening'
        )
        wrapper.unmount()
      }
    }
  )

  it.each(visemes)(
    'renders viseme "%s" (including unknown fallback) cleanly',
    (viseme) => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const wrapper = mount(DigitalHumanAvatar, {
        props: { state: 'speaking', viseme, speaking: true, persona: null },
        global: { plugins: [createTestI18n('en')] }
      })

      expect(wrapper.find('.dh-avatar').attributes('data-viseme')).toBe(viseme)
      const mouthGroup = wrapper.find('.dh-avatar__mouth')
      expect(mouthGroup.exists()).toBe(true)

      if (['a', 'o', 'e', 'i', 'u'].includes(viseme)) {
        expect(mouthGroup.find('ellipse').exists()).toBe(true)
      } else {
        // 'closed', 'rest', and unknown fallback render a path
        expect(mouthGroup.find('path').exists()).toBe(true)
      }

      wrapper.unmount()
      warnSpy.mockRestore()
    }
  )
})

describe('DigitalHumanChallenger: usePublicDirectory edge probes', () => {
  const originalScrollTo = window.scrollTo

  beforeEach(() => {
    window.scrollTo = vi.fn()
  })

  afterEach(() => {
    window.scrollTo = originalScrollTo
  })

  async function mountDirectory(fetchPage, initialPath = '/courses') {
    const Dummy = defineComponent({ template: '<div />' })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses', component: Dummy }]
    })
    await router.push(initialPath)
    await router.isReady()

    let directoryApi
    const Host = defineComponent({
      setup() {
        directoryApi = usePublicDirectory({
          fields: ['q', 'category', 'level'],
          fetchPage,
          topicsOf: (c) => [c.category],
          topicField: 'category'
        })
        return () => null
      }
    })

    const wrapper = mount(Host, { global: { plugins: [router] } })
    await flushPromises()
    return { wrapper, router, api: directoryApi }
  }

  it('derives topics from items when facets is omitted and prefers facets when provided', async () => {
    const fetchNoFacets = vi.fn().mockResolvedValue({
      items: [
        { id: '1', category: '生活口语' },
        { id: '2', category: '商务汉语' },
        { id: '3', category: '生活口语' }
      ],
      pagination: { total: 3 }
    })
    const first = await mountDirectory(fetchNoFacets)
    expect(first.api.topics.value).toEqual(['生活口语', '商务汉语'])
    expect(first.api.status.value).toBe('ready')
    first.wrapper.unmount()

    const fetchWithFacets = vi.fn().mockResolvedValue({
      items: [{ id: '1', category: '生活口语' }],
      facets: {
        categories: [
          '语音声调',
          '生活口语',
          'HSK 备考',
          '商务汉语',
          '文化口语',
          '综合汉语',
          '青少与考试',
          '语法精讲',
          'ExtraIgnored'
        ]
      },
      pagination: { total: 1 }
    })
    const second = await mountDirectory(fetchWithFacets)
    expect(second.api.topics.value).toHaveLength(8)
    expect(second.api.topics.value).not.toContain('ExtraIgnored')
    second.wrapper.unmount()
  })

  it('handles rapid query updates without out-of-order stale results overwriting latest query', async () => {
    const d1 = createDeferred()
    const d2 = createDeferred()
    const d3 = createDeferred()
    let callCount = 0

    const fetchPage = vi.fn().mockImplementation(() => {
      callCount += 1
      if (callCount === 1) return d1.promise
      if (callCount === 2) return d2.promise
      return d3.promise
    })

    const { wrapper, api } = await mountDirectory(fetchPage)

    api.form.q = 'first'
    await api.applyFilters()
    api.form.q = 'second'
    await api.applyFilters()

    // Resolve newest (#3) first, then reject #2, then resolve #1
    expect(fetchPage).toHaveBeenCalledTimes(3)
    d3.resolve({
      items: [{ id: 'newest', category: 'HSK 备考' }],
      pagination: { total: 1 }
    })
    await flushPromises()
    expect(api.items.value.map((i) => i.id)).toEqual(['newest'])
    expect(api.status.value).toBe('ready')

    d2.reject(new Error('stale error'))
    d1.resolve({
      items: [{ id: 'oldest', category: '生活口语' }],
      pagination: { total: 99 }
    })
    await flushPromises()

    expect(api.items.value.map((i) => i.id)).toEqual(['newest'])
    expect(api.total.value).toBe(1)
    expect(api.status.value).toBe('ready')

    wrapper.unmount()
  })

  it('supports level filtering, toggling, and empty results gracefully', async () => {
    const fetchPage = vi.fn().mockImplementation(async (params) => {
      if (params.level === 'advanced') {
        return { items: [], pagination: { total: 0 } }
      }
      return {
        items: [{ id: 'c1', category: '生活口语', level: 'beginner' }],
        pagination: { total: 1 }
      }
    })

    const { wrapper, router, api } = await mountDirectory(fetchPage)
    expect(api.topics.value).toEqual(['生活口语'])

    await api.toggleFilter('level', 'advanced')
    await flushPromises()

    expect(router.currentRoute.value.query.level).toBe('advanced')
    expect(api.filters.value).toEqual({ level: 'advanced' })
    expect(api.filtered.value).toBe(true)
    expect(api.status.value).toBe('empty')
    expect(api.total.value).toBe(0)
    // Topics preserved across filtered empty state when facets omitted
    expect(api.topics.value).toEqual(['生活口语'])

    // Toggling same level removes it
    await api.toggleFilter('level', 'advanced')
    await flushPromises()
    expect(router.currentRoute.value.query.level).toBeUndefined()
    expect(api.status.value).toBe('ready')

    wrapper.unmount()
  })
})

describe('DigitalHumanChallenger: public/catalog SVG integrity & security', () => {
  it('verifies all teacher & course SVGs referenced by simulated-catalog.js exist, are valid SVG/XML, and contain no scripts or external URLs', () => {
    const refs = [
      ...SIMULATED_TEACHERS.map((t) => ({ kind: 'teacher', url: t.avatarUrl })),
      ...SIMULATED_COURSES.map((c) => ({ kind: 'course', url: c.coverUrl }))
    ]
    expect(refs.length).toBe(22)

    const parser = new window.DOMParser()
    for (const refItem of refs) {
      const filePath = path.join(
        process.cwd(),
        'public',
        refItem.url.replace(/^\//, '')
      )
      expect(fs.existsSync(filePath), `${refItem.url} exists`).toBe(true)

      const content = fs.readFileSync(filePath, 'utf8')
      const doc = parser.parseFromString(content, 'image/svg+xml')
      expect(
        doc.querySelector('parsererror'),
        `${refItem.url} valid XML`
      ).toBeNull()
      expect(doc.documentElement.tagName.toLowerCase()).toBe('svg')
      expect(content).not.toMatch(/<script/i)
      expect(content).not.toMatch(/\son[a-z]+\s*=/i)
      expect(content).not.toMatch(/javascript\s*:/i)

      const withoutXmlns = content.replace(
        /xmlns(?::[a-z0-9_-]+)?\s*=\s*["']https?:\/\/www\.w3\.org\/[^"']*["']/gi,
        ''
      )
      expect(withoutXmlns, `${refItem.url} has no external URLs`).not.toMatch(
        /https?:\/\//i
      )
    }
  })
})
