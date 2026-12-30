import { customRef, onScopeDispose, ref } from 'vue'

export const ALLOWED_RATES = [0.75, 0.88, 1.05]
export const VISEMES = ['rest', 'a', 'o', 'e', 'i', 'u', 'closed']
const OPEN_VISEMES = ['a', 'o', 'e', 'i', 'u', 'closed']

const CHAR_VISEME_HINTS = {
  啊: 'a',
  妈: 'a',
  茶: 'a',
  拿: 'a',
  吧: 'a',
  吗: 'a',
  好: 'o',
  我: 'o',
  多: 'o',
  说: 'o',
  坐: 'o',
  呢: 'e',
  的: 'e',
  喝: 'e',
  这: 'e',
  热: 'e',
  你: 'i',
  一: 'i',
  七: 'i',
  几: 'i',
  谢: 'i',
  请: 'i',
  不: 'u',
  读: 'u',
  住: 'u',
  书: 'u',
  路: 'u',
  去: 'u'
}

export function buildVisemeTimeline(text = '', customSequence = null) {
  if (Array.isArray(customSequence) && customSequence.length > 0) {
    const filtered = customSequence.filter((v) => VISEMES.includes(v))
    if (filtered.length > 0) return filtered
  }

  const chars = Array.from(String(text || '').trim()).filter(
    (ch) => !/[\s，。！？、；：“”‘’.,!?;:'"()-]/.test(ch)
  )
  if (!chars.length) return ['o', 'e', 'a', 'i', 'u']

  return chars.slice(0, 28).map((ch, index) => {
    if (CHAR_VISEME_HINTS[ch]) return CHAR_VISEME_HINTS[ch]
    const lower = ch.toLowerCase()
    if (
      lower === 'a' ||
      lower === 'o' ||
      lower === 'e' ||
      lower === 'i' ||
      lower === 'u'
    ) {
      return lower
    }
    const code = ch.charCodeAt(0)
    return OPEN_VISEMES[(code + index) % OPEN_VISEMES.length]
  })
}

export function useDigitalHumanSpeech(options = {}) {
  const initialRate = ALLOWED_RATES.includes(Number(options.initialRate))
    ? Number(options.initialRate)
    : 0.88

  const isSpeaking = ref(false)
  const isListening = ref(false)
  const currentViseme = ref('rest')
  const rate = ref(initialRate)
  const muted = ref(Boolean(options.initialMuted))
  const transcriptText = ref('')
  const speechError = ref('')

  const ttsSupported = customRef((track) => ({
    get() {
      track()
      if (typeof window === 'undefined') return false
      return (
        'speechSynthesis' in window &&
        typeof window.SpeechSynthesisUtterance !== 'undefined'
      )
    },
    set() {}
  }))

  const sttSupported = customRef((track) => ({
    get() {
      track()
      if (typeof window === 'undefined') return false
      return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
    },
    set() {}
  }))

  let visemeTimer = null
  let fallbackEndTimer = null
  let recognitionInstance = null
  let activeUtteranceToken = 0
  let disposed = false

  function clearTimers() {
    if (visemeTimer !== null) {
      clearInterval(visemeTimer)
      visemeTimer = null
    }
    if (fallbackEndTimer !== null) {
      clearTimeout(fallbackEndTimer)
      fallbackEndTimer = null
    }
  }

  function finishSpeaking(token) {
    if (token !== activeUtteranceToken) return
    clearTimers()
    isSpeaking.value = false
    currentViseme.value = 'rest'
    if (typeof options.onEnd === 'function') {
      options.onEnd()
    }
  }

  function stop() {
    activeUtteranceToken += 1
    clearTimers()
    if (ttsSupported.value) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore restricted browser cancellation errors
      }
    }
    isSpeaking.value = false
    currentViseme.value = 'rest'
  }

  function setRate(nextRate) {
    const num = Number(nextRate)
    if (Number.isFinite(num) && num >= 0.5 && num <= 1.5) {
      rate.value = num
    }
  }

  function toggleMute() {
    muted.value = !muted.value
    if (muted.value) {
      stop()
    }
    return muted.value
  }

  function speak(text, speakOptions = {}) {
    if (disposed) return false
    const cleanText = String(text || '').trim()
    if (!cleanText) return false

    stop()

    if (disposed || muted.value) {
      return false
    }

    const token = activeUtteranceToken
    const effectiveRate =
      Number(speakOptions.rate) || Number(rate.value) || 0.88
    const sequence = buildVisemeTimeline(cleanText, speakOptions.visemeSequence)
    const stepMs = Math.max(95, Math.round(150 / effectiveRate))
    let stepIndex = 0
    let nativeStarted = false

    isSpeaking.value = true
    currentViseme.value = sequence[0] || 'o'

    visemeTimer = setInterval(() => {
      if (token !== activeUtteranceToken) return
      stepIndex = (stepIndex + 1) % sequence.length
      currentViseme.value = sequence[stepIndex]
    }, stepMs)

    const fallbackDuration = Math.min(
      Math.max(sequence.length * stepMs, 650),
      5200
    )

    fallbackEndTimer = setTimeout(() => {
      if (!nativeStarted) {
        finishSpeaking(token)
      }
    }, fallbackDuration)

    if (ttsSupported.value) {
      try {
        const utterance = new window.SpeechSynthesisUtterance(cleanText)
        utterance.lang = 'zh-CN'
        utterance.rate = effectiveRate
        utterance.pitch = 1.02

        utterance.onstart = () => {
          if (token !== activeUtteranceToken) return
          nativeStarted = true
          if (fallbackEndTimer !== null) {
            clearTimeout(fallbackEndTimer)
            fallbackEndTimer = setTimeout(
              () => finishSpeaking(token),
              Math.max(8500, sequence.length * stepMs + 3500)
            )
          }
          isSpeaking.value = true
        }

        utterance.onboundary = (event) => {
          if (token !== activeUtteranceToken) return
          const charIdx = Number(event?.charIndex)
          if (Number.isFinite(charIdx) && charIdx >= 0) {
            currentViseme.value = sequence[charIdx % sequence.length]
          }
        }

        utterance.onend = () => {
          finishSpeaking(token)
        }

        utterance.onerror = () => {
          finishSpeaking(token)
        }

        window.speechSynthesis.speak(utterance)
      } catch {
        // Fallback viseme timer continues and settles cleanly
      }
    }

    return true
  }

  function stopListening() {
    if (recognitionInstance) {
      try {
        recognitionInstance.stop()
      } catch {
        // Ignore stop errors
      }
    }
    isListening.value = false
  }

  function startListening(callbacks = {}) {
    if (disposed) return false
    speechError.value = ''
    const RecognitionCtor =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null

    if (!RecognitionCtor) {
      speechError.value = 'unsupported'
      if (typeof callbacks.onError === 'function') {
        callbacks.onError('unsupported')
      }
      return false
    }

    if (isListening.value && recognitionInstance) {
      stopListening()
      return false
    }

    stop()

    try {
      const rec = new RecognitionCtor()
      recognitionInstance = rec
      rec.lang = 'zh-CN'
      rec.interimResults = false
      rec.maxAlternatives = 1

      rec.onstart = () => {
        if (disposed) return
        isListening.value = true
      }

      rec.onresult = (event) => {
        if (disposed) return
        const spoken = String(event?.results?.[0]?.[0]?.transcript || '').trim()
        if (spoken) {
          transcriptText.value = spoken
          if (typeof callbacks.onResult === 'function') {
            callbacks.onResult(spoken)
          }
        }
      }

      rec.onerror = (event) => {
        if (disposed) return
        const code =
          event?.error === 'not-allowed' ||
          event?.error === 'service-not-allowed'
            ? 'denied'
            : 'unrecognized'
        speechError.value = code
        isListening.value = false
        if (typeof callbacks.onError === 'function') {
          callbacks.onError(code)
        }
      }

      rec.onend = () => {
        if (disposed) return
        isListening.value = false
        recognitionInstance = null
      }

      rec.start()
      isListening.value = true
      return true
    } catch {
      isListening.value = false
      recognitionInstance = null
      speechError.value = 'unrecognized'
      if (typeof callbacks.onError === 'function') {
        callbacks.onError('unrecognized')
      }
      return false
    }
  }

  function playChime(type = 'send') {
    if (disposed || muted.value || typeof window === 'undefined') return false
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return false

    try {
      const ctx = new AudioCtx()
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      const freq = type === 'receive' ? 587.33 : 523.25
      osc.frequency.setValueAtTime(freq, now)
      if (type === 'receive') {
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.09)
      }
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.17)
      osc.onended = () => {
        if (typeof ctx.close === 'function') {
          ctx.close().catch(() => {})
        }
      }
      return true
    } catch {
      return false
    }
  }

  onScopeDispose(() => {
    disposed = true
    stop()
    if (recognitionInstance) {
      try {
        recognitionInstance.abort?.()
      } catch {
        // Ignore abort errors on unmount
      }
      recognitionInstance = null
    }
    isListening.value = false
  })

  return {
    isSpeaking,
    isListening,
    currentViseme,
    rate,
    muted,
    ttsSupported,
    sttSupported,
    transcriptText,
    speechError,
    speak,
    stop,
    setRate,
    toggleMute,
    startListening,
    stopListening,
    playChime
  }
}
