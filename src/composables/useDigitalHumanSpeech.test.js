import { effectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  buildVisemeTimeline,
  useDigitalHumanSpeech,
  VISEMES
} from './useDigitalHumanSpeech'

describe('useDigitalHumanSpeech', () => {
  const originalSpeechSynthesis = window.speechSynthesis
  const originalUtterance = window.SpeechSynthesisUtterance
  const originalRecognition = window.SpeechRecognition
  const originalWebkitRecognition = window.webkitSpeechRecognition
  const originalAudioContext = window.AudioContext

  beforeEach(() => {
    vi.useFakeTimers()
    delete window.speechSynthesis
    delete window.SpeechSynthesisUtterance
    delete window.SpeechRecognition
    delete window.webkitSpeechRecognition
    delete window.AudioContext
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
    if (originalRecognition !== undefined) {
      window.SpeechRecognition = originalRecognition
    } else {
      delete window.SpeechRecognition
    }
    if (originalWebkitRecognition !== undefined) {
      window.webkitSpeechRecognition = originalWebkitRecognition
    } else {
      delete window.webkitSpeechRecognition
    }
    if (originalAudioContext !== undefined) {
      window.AudioContext = originalAudioContext
    } else {
      delete window.AudioContext
    }
  })

  it('builds valid viseme timelines from Chinese characters and custom sequences', () => {
    const derived = buildVisemeTimeline('你好，乌龙茶')
    expect(derived.length).toBeGreaterThan(0)
    derived.forEach((v) => expect(VISEMES).toContain(v))

    const custom = buildVisemeTimeline('你好', ['o', 'a', 'invalid', 'u'])
    expect(custom).toEqual(['o', 'a', 'u'])
  })

  it('drives deterministic viseme cycling and settles to rest without speechSynthesis', () => {
    const onEnd = vi.fn()
    const scope = effectScope()
    const speech = scope.run(() =>
      useDigitalHumanSpeech({ initialRate: 0.88, onEnd })
    )

    expect(speech.ttsSupported.value).toBe(false)
    expect(speech.isSpeaking.value).toBe(false)
    expect(speech.currentViseme.value).toBe('rest')

    const started = speech.speak('你好欢迎光临', {
      visemeSequence: ['o', 'a', 'i', 'u']
    })
    expect(started).toBe(true)
    expect(speech.isSpeaking.value).toBe(true)
    expect(speech.currentViseme.value).toBe('o')

    vi.advanceTimersByTime(180)
    expect(speech.isSpeaking.value).toBe(true)
    expect(speech.currentViseme.value).toBe('a')

    vi.advanceTimersByTime(1200)
    expect(speech.isSpeaking.value).toBe(false)
    expect(speech.currentViseme.value).toBe('rest')
    expect(onEnd).toHaveBeenCalledTimes(1)

    scope.stop()
  })

  it('stops playback immediately and respects mute toggle and rate changes', () => {
    const scope = effectScope()
    const speech = scope.run(() => useDigitalHumanSpeech())

    speech.setRate(1.05)
    expect(speech.rate.value).toBe(1.05)

    speech.speak('请问这里有热乌龙茶吗')
    expect(speech.isSpeaking.value).toBe(true)

    speech.stop()
    expect(speech.isSpeaking.value).toBe(false)
    expect(speech.currentViseme.value).toBe('rest')

    speech.speak('我想喝茶')
    expect(speech.isSpeaking.value).toBe(true)
    expect(speech.toggleMute()).toBe(true)
    expect(speech.muted.value).toBe(true)
    expect(speech.isSpeaking.value).toBe(false)
    expect(speech.speak('不会播放')).toBe(false)

    scope.stop()
  })

  it('integrates with Web Speech API utterances including boundary and end events', () => {
    let lastUtterance = null
    const cancelMock = vi.fn()
    const speakMock = vi.fn((utt) => {
      lastUtterance = utt
    })

    window.speechSynthesis = { cancel: cancelMock, speak: speakMock }
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text
        this.lang = ''
        this.rate = 1
        this.pitch = 1
      }
    }

    const scope = effectScope()
    const speech = scope.run(() => useDigitalHumanSpeech({ initialRate: 0.75 }))

    expect(speech.ttsSupported.value).toBe(true)
    speech.speak('你好吗', { visemeSequence: ['i', 'o', 'a'] })

    expect(speakMock).toHaveBeenCalledTimes(1)
    expect(lastUtterance.lang).toBe('zh-CN')
    expect(lastUtterance.rate).toBe(0.75)

    lastUtterance.onstart()
    lastUtterance.onboundary({ charIndex: 2 })
    expect(speech.currentViseme.value).toBe('a')

    lastUtterance.onend()
    expect(speech.isSpeaking.value).toBe(false)
    expect(speech.currentViseme.value).toBe('rest')

    scope.stop()
    expect(cancelMock).toHaveBeenCalled()
  })

  it('reports unsupported STT gracefully and handles mocked recognition results', () => {
    const scope = effectScope()
    const speech = scope.run(() => useDigitalHumanSpeech())
    const onError = vi.fn()
    const onResult = vi.fn()

    expect(speech.sttSupported.value).toBe(false)
    expect(speech.startListening({ onError })).toBe(false)
    expect(speech.speechError.value).toBe('unsupported')
    expect(onError).toHaveBeenCalledWith('unsupported')

    let recognitionInstance = null
    window.webkitSpeechRecognition = class {
      constructor() {
        recognitionInstance = this
      }
      start() {
        this.onstart?.()
      }
      stop() {
        this.onend?.()
      }
    }

    expect(speech.sttSupported.value).toBe(true)
    expect(speech.startListening({ onResult, onError })).toBe(true)
    expect(speech.isListening.value).toBe(true)

    recognitionInstance.onresult({
      results: [[{ transcript: '我要一杯热乌龙茶' }]]
    })
    expect(speech.transcriptText.value).toBe('我要一杯热乌龙茶')
    expect(onResult).toHaveBeenCalledWith('我要一杯热乌龙茶')

    recognitionInstance.onend()
    expect(speech.isListening.value).toBe(false)

    scope.stop()
  })

  it('plays optional Web Audio chime safely with or without AudioContext', () => {
    const scope = effectScope()
    const speech = scope.run(() => useDigitalHumanSpeech())

    expect(speech.playChime('send')).toBe(false)

    const startMock = vi.fn()
    const stopMock = vi.fn()
    window.AudioContext = class {
      constructor() {
        this.currentTime = 0
        this.destination = {}
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn()
          },
          connect: vi.fn(),
          start: startMock,
          stop: stopMock
        }
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn()
          },
          connect: vi.fn()
        }
      }
    }

    expect(speech.playChime('receive')).toBe(true)
    expect(startMock).toHaveBeenCalled()
    expect(stopMock).toHaveBeenCalled()

    scope.stop()
  })

  it('ignores speech recognition callbacks fired after scope disposal', () => {
    let recognitionInstance = null
    const abortMock = vi.fn()
    window.webkitSpeechRecognition = class {
      constructor() {
        recognitionInstance = this
      }
      start() {
        this.onstart?.()
      }
      abort() {
        abortMock()
      }
    }

    const onResult = vi.fn()
    const onError = vi.fn()
    const scope = effectScope()
    const speech = scope.run(() => useDigitalHumanSpeech())

    expect(speech.startListening({ onResult, onError })).toBe(true)
    scope.stop()
    expect(abortMock).toHaveBeenCalledTimes(1)

    recognitionInstance.onresult({ results: [[{ transcript: '晚到结果' }]] })
    recognitionInstance.onerror({ error: 'aborted' })
    recognitionInstance.onend()

    expect(onResult).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
    expect(speech.transcriptText.value).toBe('')
  })
})
