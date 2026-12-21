<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import teacherAvatar from '@/assets/icon/teacher.png'
import studentAvatar from '@/assets/student/avatar-default.svg'
import {
  createDialogue,
  getDialogue,
  getDialogues,
  sendDialogueMessage
} from '@/api/platform'

const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()
const { t: lt } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      status: {
        speaking: '正在朗读回复',
        listening: '正在聆听你的发音',
        thinking: '正在生成反馈',
        ready: '准备就绪'
      },
      controls: {
        rateLabel: '语速',
        rateSlow: '慢速 0.75×',
        rateNatural: '自然 0.88×',
        rateFluent: '流利 1.05×',
        replayLast: '重听上一句',
        stopAudio: '停止朗读',
        ttsUnsupported: '当前浏览器不支持语音朗读',
        pinyinOn: '拼音标注：开',
        pinyinOff: '拼音标注：关',
        turnsCount: '{count} 轮对话',
        replayTurn: '点击朗读'
      },
      fallback: {
        title: '当前浏览器不支持语音识别输入',
        body: '你可以直接在下方输入中文或点击关键词快捷填入，仍可使用自动朗读与语速调节来跟读练习。'
      },
      chips: {
        label: '点击关键词填入表达'
      },
      coaching: {
        title: '即时口语反馈',
        pinyinLabel: '拼音参考',
        tipLabel: '表达提示',
        repliesLabel: '推荐跟读表达（点击填入）',
        emptyTitle: '开口试一句',
        emptyBody:
          '发送中文或点击下方关键词开始练习，系统将实时提供拼音、语调提示与推荐接话。'
      },
      tones: {
        toggle: '声调指南',
        heading: '普通话四声与轻声速览',
        hint: '跟读时注意音高起落与声调对比',
        t1Name: '一声 · 高平',
        t1Pitch: '55',
        t1Sample: 'mā 妈',
        t2Name: '二声 · 上扬',
        t2Pitch: '35',
        t2Sample: 'má 麻',
        t3Name: '三声 · 曲折',
        t3Pitch: '214',
        t3Sample: 'mǎ 马',
        t4Name: '四声 · 全降',
        t4Pitch: '51',
        t4Sample: 'mà 骂',
        t5Name: '轻声 · 短轻',
        t5Pitch: '·',
        t5Sample: 'ma 吗'
      },
      mic: {
        stopLabel: '停止录音',
        denied: '未获得麦克风权限，请改用下方文字输入或检查浏览器权限设置。'
      }
    },
    en: {
      status: {
        speaking: 'Speaking reply',
        listening: 'Listening to you',
        thinking: 'Preparing feedback',
        ready: 'Ready'
      },
      controls: {
        rateLabel: 'Speed',
        rateSlow: 'Slow 0.75×',
        rateNatural: 'Natural 0.88×',
        rateFluent: 'Fluent 1.05×',
        replayLast: 'Replay last reply',
        stopAudio: 'Stop audio',
        ttsUnsupported: 'Speech synthesis is unavailable in this browser',
        pinyinOn: 'Pinyin: On',
        pinyinOff: 'Pinyin: Off',
        turnsCount: '{count} turns',
        replayTurn: 'Listen'
      },
      fallback: {
        title: 'Voice input is unavailable in this browser',
        body: 'Type your Chinese reply below or tap a keyword chip to practise—Web Speech audio playback and speed controls remain ready.'
      },
      chips: {
        label: 'Tap a keyword to insert'
      },
      coaching: {
        title: 'Live speaking feedback',
        pinyinLabel: 'Pinyin',
        tipLabel: 'Coaching tip',
        repliesLabel: 'Suggested follow-ups (tap to insert)',
        emptyTitle: 'Start speaking or typing',
        emptyBody:
          'Send a Chinese response or tap a keyword below to unlock real-time pinyin, tone tips, and follow-up phrases.'
      },
      tones: {
        toggle: 'Tone guide',
        heading: 'Mandarin tone contour reference',
        hint: 'Match pitch height and contour when shadowing aloud',
        t1Name: '1st · High',
        t1Pitch: '55',
        t1Sample: 'mā mother',
        t2Name: '2nd · Rising',
        t2Pitch: '35',
        t2Sample: 'má hemp',
        t3Name: '3rd · Dipping',
        t3Pitch: '214',
        t3Sample: 'mǎ horse',
        t4Name: '4th · Falling',
        t4Pitch: '51',
        t4Sample: 'mà scold',
        t5Name: 'Neutral',
        t5Pitch: '·',
        t5Sample: 'ma particle'
      },
      mic: {
        stopLabel: 'Stop listening',
        denied:
          'Microphone permission was denied. Continue with typed practice below or enable microphone access.'
      }
    }
  }
})

const session = ref(null)
const loading = ref(true)
const sending = ref(false)
const listening = ref(false)
const speaking = ref(false)
const autoSpeak = ref(true)
const speechRate = ref(0.88)
const message = ref('')
const errorMessage = ref('')
const transcript = ref(null)
const stage = ref(null)
const composerInput = ref(null)
const latestCoaching = ref(null)
const showPinyin = ref(true)
const showToneGuide = ref(false)

const SpeechRecognition =
  typeof window === 'undefined'
    ? null
    : window.SpeechRecognition || window.webkitSpeechRecognition
const canListen = computed(() => Boolean(SpeechRecognition))
const canSpeak =
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof window.SpeechSynthesisUtterance !== 'undefined'

const lastTutorTurn = computed(
  () =>
    session.value?.turns
      ?.slice()
      .reverse()
      .find((turn) => turn.speaker === 'tutor') || null
)

const statusState = computed(() => {
  if (speaking.value) return 'speaking'
  if (listening.value) return 'listening'
  if (sending.value) return 'thinking'
  return 'ready'
})

const statusLabel = computed(() => {
  if (speaking.value) return lt('status.speaking')
  if (listening.value) return lt('status.listening')
  if (sending.value) return lt('status.thinking')
  return lt('status.ready')
})

const usedKeywords = computed(() => {
  const keywords = session.value?.keywords || []
  const studentText = (session.value?.turns || [])
    .filter((turn) => turn.speaker === 'student')
    .map((turn) => turn.content)
    .join('\n')
  const matched = Array.isArray(latestCoaching.value?.matchedKeywords)
    ? latestCoaching.value.matchedKeywords
    : []
  return new Set([
    ...keywords.filter((keyword) => studentText.includes(keyword)),
    ...matched
  ])
})

const coachingTipsList = computed(() => {
  const raw = latestCoaching.value?.tips
  if (!raw) return []
  return Array.isArray(raw) ? raw.filter(Boolean) : [String(raw)]
})

const suggestedRepliesList = computed(() => {
  const raw = latestCoaching.value?.suggestedReplies
  return Array.isArray(raw) ? raw.filter(Boolean) : []
})

const toneItems = computed(() => [
  {
    id: '1',
    mark: 'ˉ',
    name: lt('tones.t1Name'),
    pitch: lt('tones.t1Pitch'),
    sample: lt('tones.t1Sample')
  },
  {
    id: '2',
    mark: 'ˊ',
    name: lt('tones.t2Name'),
    pitch: lt('tones.t2Pitch'),
    sample: lt('tones.t2Sample')
  },
  {
    id: '3',
    mark: 'ˇ',
    name: lt('tones.t3Name'),
    pitch: lt('tones.t3Pitch'),
    sample: lt('tones.t3Sample')
  },
  {
    id: '4',
    mark: 'ˋ',
    name: lt('tones.t4Name'),
    pitch: lt('tones.t4Pitch'),
    sample: lt('tones.t4Sample')
  },
  {
    id: '5',
    mark: '·',
    name: lt('tones.t5Name'),
    pitch: lt('tones.t5Pitch'),
    sample: lt('tones.t5Sample')
  }
])

const localizedError = (error, fallbackKey) =>
  locale.value === 'zh' && error?.response?.data?.msg
    ? error.response.data.msg
    : t(fallbackKey)

async function scrollToBottom() {
  await nextTick()
  stage.value?.scrollTo({ top: stage.value.scrollHeight, behavior: 'smooth' })
}

function stopSpeaking() {
  if (canSpeak) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Ignore synthesis cancellation errors in restricted browsers.
    }
  }
  speaking.value = false
}

function speak(text) {
  if (!canSpeak || !text) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = Number(speechRate.value) || 0.88
    utterance.pitch = 1.02
    utterance.onstart = () => {
      speaking.value = true
    }
    utterance.onend = () => {
      speaking.value = false
    }
    utterance.onerror = () => {
      speaking.value = false
    }
    speaking.value = true
    window.speechSynthesis.speak(utterance)
  } catch {
    speaking.value = false
  }
}

async function loadSession() {
  loading.value = true
  errorMessage.value = ''
  try {
    let sessionId = route.query.dialogueId
    if (!sessionId) {
      const data = await getDialogues({ page: 1, pageSize: 1 })
      sessionId = data.items[0]?.id
    }
    if (!sessionId) {
      const created = await createDialogue({
        title: t('digitalHuman.defaultSessionTitle'),
        keywords: [
          t('digitalHuman.defaultKeywords.0'),
          t('digitalHuman.defaultKeywords.1'),
          t('digitalHuman.defaultKeywords.2')
        ]
      })
      sessionId = created.id
    }
    session.value = await getDialogue(sessionId)
    const lastCoachingTurn = session.value?.turns
      ?.slice()
      .reverse()
      .find((turn) => turn.speaker === 'tutor' && turn.coaching)
    latestCoaching.value = lastCoachingTurn?.coaching || null
    await router.replace({ query: { dialogueId: sessionId } })
    await scrollToBottom()
  } catch (error) {
    errorMessage.value = localizedError(
      error,
      'digitalHuman.messages.loadFailed'
    )
  } finally {
    loading.value = false
  }
}

async function send() {
  const content = message.value.trim()
  if (!content || sending.value || !session.value?.id) return
  sending.value = true
  message.value = ''
  try {
    const data = await sendDialogueMessage(session.value.id, content)
    const coaching =
      data?.coaching ||
      data?.turns?.findLast?.((turn) => turn.speaker === 'tutor')?.coaching ||
      null
    const incomingTurns = (data?.turns || []).map((turn) =>
      turn.speaker === 'tutor' && coaching ? { ...turn, coaching } : turn
    )
    session.value.turns.push(...incomingTurns)
    session.value.provider = data.provider
    if (coaching) {
      latestCoaching.value = coaching
    }
    await scrollToBottom()
    const tutorReply = data.turns.findLast((turn) => turn.speaker === 'tutor')
    if (autoSpeak.value && tutorReply && canSpeak) {
      speak(tutorReply.content)
    }
  } catch (error) {
    message.value = content
    ElMessage.error(localizedError(error, 'digitalHuman.messages.sendFailed'))
  } finally {
    sending.value = false
  }
}

function insertKeyword(keyword) {
  if (!keyword) return
  message.value = message.value ? `${message.value}${keyword}` : keyword
  nextTick(() => {
    composerInput.value?.focus?.()
  })
}

function toggleListening() {
  if (!SpeechRecognition) return
  if (listening.value && transcript.value) {
    transcript.value.stop()
    return
  }

  stopSpeaking()
  try {
    transcript.value = new SpeechRecognition()
    transcript.value.lang = 'zh-CN'
    transcript.value.interimResults = false
    transcript.value.maxAlternatives = 1
    transcript.value.onstart = () => {
      listening.value = true
    }
    transcript.value.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || ''
      if (spoken) {
        message.value = message.value ? `${message.value} ${spoken}` : spoken
      }
    }
    transcript.value.onerror = (event) => {
      if (
        event?.error === 'not-allowed' ||
        event?.error === 'service-not-allowed'
      ) {
        ElMessage.warning(lt('mic.denied'))
      } else {
        ElMessage.info(t('digitalHuman.messages.speechUnrecognized'))
      }
    }
    transcript.value.onend = () => {
      listening.value = false
      transcript.value = null
    }
    transcript.value.start()
  } catch {
    listening.value = false
    transcript.value = null
    ElMessage.info(t('digitalHuman.messages.speechUnrecognized'))
  }
}

onMounted(loadSession)
onBeforeUnmount(() => {
  transcript.value?.abort()
  stopSpeaking()
})
</script>

<template>
  <div class="immersion-room">
    <header class="room-header">
      <div class="room-header__left">
        <button
          type="button"
          class="back-btn"
          @click="router.push('/student/chatTurn')"
        >
          {{ t('digitalHuman.backToLab') }}
        </button>

        <div class="room-status" role="status" aria-live="polite">
          <span class="live-dot" :class="statusState" aria-hidden="true"></span>
          <strong>{{ t('digitalHuman.assistantName') }}</strong>
          <span class="status-pill" :class="statusState">{{
            statusLabel
          }}</span>
          <small class="provider-chip">{{
            session?.provider === 'external'
              ? t('digitalHuman.providerExternal')
              : t('digitalHuman.providerLocal')
          }}</small>
        </div>
      </div>

      <div class="speech-controls">
        <label class="rate-picker">
          <span>{{ lt('controls.rateLabel') }}</span>
          <select
            v-model.number="speechRate"
            class="tabular-nums"
            :disabled="!canSpeak"
            :aria-label="lt('controls.rateLabel')"
          >
            <option :value="0.75">{{ lt('controls.rateSlow') }}</option>
            <option :value="0.88">{{ lt('controls.rateNatural') }}</option>
            <option :value="1.05">{{ lt('controls.rateFluent') }}</option>
          </select>
        </label>

        <button
          v-if="speaking"
          type="button"
          class="audio-control-btn audio-control-btn--stop"
          @click="stopSpeaking"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="10" height="10" rx="2" />
          </svg>
          <span>{{ lt('controls.stopAudio') }}</span>
        </button>
        <button
          v-else
          type="button"
          class="audio-control-btn"
          :disabled="!canSpeak || !lastTutorTurn"
          :title="canSpeak ? undefined : lt('controls.ttsUnsupported')"
          @click="lastTutorTurn && speak(lastTutorTurn.content)"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M4.2 2.8a.75.75 0 0 1 1.12-.65l8 4.7a.75.75 0 0 1 0 1.3l-8 4.7A.75.75 0 0 1 4.2 12.2V2.8Z"
            />
          </svg>
          <span>{{ lt('controls.replayLast') }}</span>
        </button>

        <div class="switch-pill">
          <el-switch
            v-model="autoSpeak"
            :disabled="!canSpeak"
            :active-text="t('digitalHuman.autoSpeak')"
          />
        </div>
      </div>
    </header>

    <el-skeleton v-if="loading" class="room-loading" :rows="10" animated />
    <el-result v-else-if="errorMessage" icon="error" :title="errorMessage">
      <template #extra>
        <el-button type="primary" @click="loadSession">{{
          t('digitalHuman.reenter')
        }}</el-button>
      </template>
    </el-result>

    <div v-else-if="session" class="room-grid">
      <section class="avatar-stage">
        <div class="stage-ambient" aria-hidden="true"></div>
        <div class="orbital orbital-one" aria-hidden="true"></div>
        <div class="orbital orbital-two" aria-hidden="true"></div>

        <div class="avatar-ring-wrap" :class="statusState">
          <div class="audio-status-ring" aria-hidden="true"></div>
          <div class="avatar-frame" :class="statusState">
            <img :src="teacherAvatar" :alt="t('digitalHuman.assistantAlt')" />
          </div>
          <span class="stage-live-pill" aria-live="polite">
            <i aria-hidden="true"></i>
            {{ statusLabel }}
          </span>
        </div>

        <p class="stage-eyebrow">{{ t('digitalHuman.assistantSubtitle') }}</p>
        <h1>{{ session.title }}</h1>

        <div v-if="session.keywords?.length" class="keywords">
          <span
            v-for="keyword in session.keywords"
            :key="keyword"
            :class="{ mastered: usedKeywords.has(keyword) }"
          >
            <i v-if="usedKeywords.has(keyword)" aria-hidden="true">✓</i>
            {{ keyword }}
          </span>
        </div>

        <div
          class="voice-wave"
          :class="{ active: speaking || sending || listening }"
          aria-hidden="true"
        >
          <i v-for="index in 14" :key="index"></i>
        </div>
      </section>

      <section class="practice-console">
        <header class="console-header">
          <div class="console-heading">
            <span class="console-eyebrow">{{
              t('digitalHuman.livePracticeEyebrow')
            }}</span>
            <div class="console-title-row">
              <h2>{{ t('digitalHuman.practiceTitle') }}</h2>
              <span class="turn-count-pill tabular-nums">
                {{
                  lt('controls.turnsCount', {
                    count: session.turns?.length || 0
                  })
                }}
              </span>
            </div>
            <p class="console-hint">{{ t('digitalHuman.tapToSpeakHint') }}</p>
          </div>

          <div class="console-tools">
            <button
              type="button"
              class="console-toggle-btn"
              :class="{ active: showPinyin }"
              :aria-pressed="showPinyin"
              @click="showPinyin = !showPinyin"
            >
              {{
                showPinyin ? lt('controls.pinyinOn') : lt('controls.pinyinOff')
              }}
            </button>
            <button
              type="button"
              class="console-toggle-btn"
              :class="{ active: showToneGuide }"
              :aria-pressed="showToneGuide"
              @click="showToneGuide = !showToneGuide"
            >
              {{ lt('tones.toggle') }}
            </button>
          </div>
        </header>

        <section
          v-if="showToneGuide"
          class="tone-guide"
          :aria-label="lt('tones.heading')"
        >
          <div class="tone-guide__head">
            <strong>{{ lt('tones.heading') }}</strong>
            <span>{{ lt('tones.hint') }}</span>
          </div>
          <div class="tone-guide__grid">
            <div v-for="tone in toneItems" :key="tone.id" class="tone-card">
              <div class="tone-card__top">
                <span class="tone-mark">{{ tone.mark }}</span>
                <span class="tone-pitch tabular-nums">{{ tone.pitch }}</span>
              </div>
              <strong>{{ tone.name }}</strong>
              <small lang="zh-Latn">{{ tone.sample }}</small>
            </div>
          </div>
        </section>

        <div ref="stage" class="turn-stage" aria-live="polite">
          <article
            v-for="turn in session.turns"
            :key="turn.id"
            :class="['practice-turn', turn.speaker]"
          >
            <img
              v-if="turn.speaker !== 'system'"
              :src="turn.speaker === 'student' ? studentAvatar : teacherAvatar"
              alt=""
            />
            <div class="turn-content">
              <div class="turn-meta">
                <small>
                  {{
                    turn.speaker === 'student'
                      ? t('digitalHuman.speakers.student')
                      : turn.speaker === 'tutor'
                        ? t('digitalHuman.speakers.tutor')
                        : t('digitalHuman.speakers.system')
                  }}
                </small>
                <span
                  v-if="turn.speaker === 'tutor' && canSpeak"
                  class="turn-replay-cue"
                >
                  {{ lt('controls.replayTurn') }}
                </span>
              </div>
              <button
                v-if="turn.speaker === 'tutor'"
                type="button"
                class="tutor-reply-btn"
                :disabled="!canSpeak"
                :aria-label="t('digitalHuman.speakAgainLabel')"
                :title="canSpeak ? undefined : lt('controls.ttsUnsupported')"
                @click="speak(turn.content)"
              >
                {{ turn.content }}
              </button>
              <p v-else class="turn-text">{{ turn.content }}</p>
              <p
                v-if="showPinyin && turn.coaching?.pinyin"
                lang="zh-Latn"
                class="feedback-pinyin turn-coaching-pinyin"
              >
                {{ lt('coaching.pinyinLabel') }}: {{ turn.coaching.pinyin }}
              </p>
            </div>
          </article>
          <div v-if="sending" class="thinking">
            <span class="thinking-dot" aria-hidden="true"></span>
            {{ t('digitalHuman.thinking') }}
          </div>
        </div>

        <div class="console-cards">
          <section
            v-if="
              latestCoaching &&
              (coachingTipsList.length ||
                (showPinyin && latestCoaching.pinyin) ||
                suggestedRepliesList.length)
            "
            class="coaching-banner"
            role="status"
            aria-live="polite"
          >
            <div class="coaching-banner__head">
              <strong>{{ lt('coaching.title') }}</strong>
            </div>
            <p
              v-if="showPinyin && latestCoaching.pinyin"
              lang="zh-Latn"
              class="feedback-pinyin coaching-banner__pinyin"
            >
              <span>{{ lt('coaching.pinyinLabel') }}:</span>
              {{ latestCoaching.pinyin }}
            </p>
            <div v-if="coachingTipsList.length" class="coaching-banner__tips">
              <span class="coaching-banner__label"
                >{{ lt('coaching.tipLabel') }}:</span
              >
              <span>{{ coachingTipsList.join(' · ') }}</span>
            </div>
            <div
              v-if="suggestedRepliesList.length"
              class="coaching-banner__replies"
            >
              <span class="coaching-banner__label">{{
                lt('coaching.repliesLabel')
              }}</span>
              <div class="suggested-reply-list">
                <button
                  v-for="reply in suggestedRepliesList"
                  :key="reply"
                  type="button"
                  class="suggested-reply-chip"
                  @click="insertKeyword(reply)"
                >
                  {{ reply }}
                </button>
              </div>
            </div>
          </section>

          <section
            v-else
            class="prompt-guide-card"
            role="status"
            aria-live="polite"
          >
            <strong>{{ lt('coaching.emptyTitle') }}</strong>
            <p>{{ lt('coaching.emptyBody') }}</p>
          </section>

          <div
            v-if="!canListen"
            class="speech-fallback-notice"
            role="status"
            aria-live="polite"
          >
            <strong>{{ lt('fallback.title') }}</strong>
            <p>{{ lt('fallback.body') }}</p>
          </div>

          <div
            v-if="session.keywords?.length"
            class="keyword-chips"
            :aria-label="lt('chips.label')"
          >
            <span class="keyword-chips__label">{{ lt('chips.label') }}:</span>
            <button
              v-for="keyword in session.keywords"
              :key="keyword"
              type="button"
              class="keyword-chip"
              :class="{ mastered: usedKeywords.has(keyword) }"
              @click="insertKeyword(keyword)"
            >
              {{ usedKeywords.has(keyword) ? '✓' : '+' }} {{ keyword }}
            </button>
          </div>
        </div>

        <form class="voice-composer" @submit.prevent="send">
          <button
            class="microphone"
            type="button"
            :disabled="!canListen"
            :aria-disabled="!canListen ? 'true' : undefined"
            :class="{ listening }"
            :aria-label="
              listening
                ? lt('mic.stopLabel')
                : canListen
                  ? t('digitalHuman.micTitleSupported')
                  : t('digitalHuman.micTitleUnsupported')
            "
            :title="
              listening
                ? lt('mic.stopLabel')
                : canListen
                  ? t('digitalHuman.micTitleSupported')
                  : t('digitalHuman.micTitleUnsupported')
            "
            @click="toggleListening"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" x2="12" y1="19" y2="22" />
            </svg>
            <span>{{
              listening
                ? t('digitalHuman.micRecording')
                : t('digitalHuman.micIdle')
            }}</span>
          </button>
          <el-input
            ref="composerInput"
            v-model="message"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 4 }"
            maxlength="2000"
            :aria-label="t('digitalHuman.composerLabel')"
            :placeholder="t('digitalHuman.composerPlaceholder')"
            @keydown.enter.exact.prevent="send"
          />
          <el-button type="primary" native-type="submit" :loading="sending">
            {{ t('digitalHuman.sendButton') }}
          </el-button>
        </form>
      </section>
    </div>
  </div>
</template>

<style scoped>
.immersion-room {
  --paper: var(--color-paper);
  --surface: var(--color-surface);
  --ink: var(--color-ink);
  --jade: var(--color-jade);
  --cinnabar: var(--color-cinnabar);
  --cinnabar-text: var(--color-cinnabar-hover);
  --gold: var(--color-gold);
  --muted: var(--color-ink-muted);
  --line: var(--color-line-strong);
  min-width: 0;
  min-height: calc(100vh - 72px);
  color: var(--ink);
  background:
    radial-gradient(
      circle at 12% 18%,
      rgba(184, 138, 59, 0.08),
      transparent 32%
    ),
    radial-gradient(circle at 86% 80%, rgba(36, 94, 83, 0.07), transparent 28%),
    var(--paper);
  font-family: var(--font-body);
}

.room-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
  padding: 12px clamp(14px, 3.5vw, 40px);
}

.room-header__left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px 16px;
}

.back-btn {
  min-height: 44px;
  border: 1px solid var(--line);
  border-radius: var(--radius-xs);
  padding: 8px 14px;
  color: var(--ink);
  background: var(--paper);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.back-btn:hover {
  border-color: var(--jade);
  background: var(--color-paper-tint);
}

.back-btn:focus-visible,
.microphone:focus-visible,
.tutor-reply-btn:focus-visible,
.audio-control-btn:focus-visible,
.console-toggle-btn:focus-visible,
.suggested-reply-chip:focus-visible,
.keyword-chip:focus-visible,
.rate-picker select:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.room-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
}

.room-status small {
  color: var(--jade);
  font: 700 12px var(--font-mono);
  letter-spacing: 0.08em;
}

.status-pill {
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  background: var(--color-success-soft);
  color: var(--jade);
  font-size: 12px;
  font-weight: 700;
}

.status-pill.speaking,
.status-pill.thinking {
  background: var(--color-gold-soft);
  color: var(--color-gold-ink);
}

.status-pill.listening {
  background: var(--color-danger-soft);
  color: var(--cinnabar-text);
}

.live-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--jade);
  box-shadow: 0 0 0 4px rgba(36, 94, 83, 0.16);
}

.live-dot.speaking,
.live-dot.listening {
  background: var(--cinnabar);
  box-shadow: 0 0 0 5px rgba(179, 66, 52, 0.22);
}

.live-dot.thinking {
  background: var(--gold);
  box-shadow: 0 0 0 5px rgba(184, 137, 54, 0.22);
}

.speech-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.rate-picker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
}

.rate-picker select {
  min-height: 44px;
  padding: 6px 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-xs);
  background: var(--surface);
  color: var(--ink);
  font-size: 13px;
}

.audio-control-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 14px;
  border: 1px solid var(--jade);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--jade);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.audio-control-btn:hover:not(:disabled) {
  background: var(--color-jade-soft);
}

.audio-control-btn--stop {
  border-color: var(--cinnabar);
  background: var(--color-danger-soft);
  color: var(--cinnabar-text);
}

.audio-control-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  border-color: var(--line);
  color: var(--muted);
}

.switch-pill {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}

.room-loading {
  padding: 60px 24px;
}

.room-grid {
  display: grid;
  min-width: 0;
  min-height: calc(100vh - 144px);
  grid-template-columns: minmax(260px, 0.8fr) minmax(0, 1.2fr);
}

.avatar-stage {
  position: relative;
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid var(--line);
  padding: 36px 24px;
  text-align: center;
  color: var(--color-paper-soft);
  background: linear-gradient(
    155deg,
    var(--color-ink) 0%,
    var(--color-ink-soft) 100%
  );
}

.stage-ambient {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(
      circle at 50% 34%,
      color-mix(in srgb, var(--color-gold) 18%, transparent),
      transparent 52%
    ),
    radial-gradient(
      circle at 20% 80%,
      color-mix(in srgb, var(--color-jade) 30%, transparent),
      transparent 48%
    );
}

.avatar-ring-wrap {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: center;
  padding: 12px;
}

.audio-status-ring {
  position: absolute;
  top: 2px;
  left: 50%;
  width: calc(clamp(140px, 18vw, 220px) + 20px);
  height: calc(clamp(140px, 18vw, 220px) + 20px);
  transform: translateX(-50%);
  border-radius: 50%;
  border: 2px solid rgba(255, 253, 248, 0.22);
  pointer-events: none;
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.avatar-ring-wrap.speaking .audio-status-ring {
  border-color: transparent;
  background: conic-gradient(
    from 0deg,
    rgba(242, 187, 104, 0.92),
    rgba(136, 203, 185, 0.35),
    rgba(242, 187, 104, 0.92)
  );
  -webkit-mask: radial-gradient(
    farthest-side,
    transparent calc(100% - 3px),
    #000 calc(100% - 2px)
  );
  mask: radial-gradient(
    farthest-side,
    transparent calc(100% - 3px),
    #000 calc(100% - 2px)
  );
  box-shadow: 0 0 28px rgba(242, 187, 104, 0.34);
  animation: rotate 4s linear infinite;
}

.avatar-ring-wrap.listening .audio-status-ring {
  border-color: #88cbb9;
  box-shadow: 0 0 0 8px rgba(136, 203, 185, 0.22);
  animation: ring-pulse 1.4s ease-in-out infinite;
}

.avatar-ring-wrap.thinking .audio-status-ring {
  border-color: rgba(242, 187, 104, 0.72);
  border-style: dashed;
  animation: rotate 6s linear infinite;
}

.avatar-frame {
  position: relative;
  z-index: 1;
  width: clamp(140px, 18vw, 220px);
  overflow: hidden;
  border: 2px solid rgba(255, 253, 248, 0.45);
  border-radius: 50%;
  padding: 10px;
  background: rgba(255, 253, 248, 0.08);
  box-shadow: 0 0 50px rgba(15, 38, 43, 0.35);
  aspect-ratio: 1;
  transition:
    box-shadow var(--transition-base),
    border-color var(--transition-base);
}

.avatar-frame.speaking {
  border-color: #f2bb68;
  box-shadow: 0 0 0 8px rgba(242, 187, 104, 0.24);
}

.avatar-frame.listening {
  border-color: #9be3cd;
  box-shadow: 0 0 0 8px rgba(155, 227, 205, 0.24);
}

.avatar-frame.thinking {
  border-color: rgba(242, 187, 104, 0.75);
}

.avatar-frame img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.stage-live-pill {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: -14px;
  padding: 5px 12px;
  border: 1px solid rgba(255, 253, 248, 0.26);
  border-radius: var(--radius-pill);
  background: rgba(11, 31, 35, 0.88);
  color: var(--color-paper-soft);
  font-size: 12px;
  font-weight: 700;
  backdrop-filter: blur(8px);
  box-shadow: var(--shadow-sm);
}

.stage-live-pill i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #88cbb9;
}

.avatar-ring-wrap.speaking .stage-live-pill i {
  background: #f2bb68;
}

.avatar-ring-wrap.listening .stage-live-pill i {
  background: #ff8e7e;
}

.avatar-ring-wrap.thinking .stage-live-pill i {
  background: #f2bb68;
}

.orbital {
  position: absolute;
  border: 1px solid rgba(255, 253, 248, 0.16);
  border-radius: 50%;
  animation: rotate 28s linear infinite;
}

.orbital::after {
  position: absolute;
  top: 8%;
  left: 16%;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #f2bb68;
  content: '';
}

.orbital-one {
  width: 340px;
  height: 340px;
}

.orbital-two {
  width: 460px;
  height: 460px;
  animation-direction: reverse;
  animation-duration: 40s;
}

.stage-eyebrow {
  z-index: 1;
  margin: 22px 0 6px;
  color: #cfe4d9;
  font: 700 12px var(--font-mono);
  letter-spacing: 0.12em;
}

.avatar-stage h1 {
  z-index: 1;
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(22px, 3vw, 36px);
  color: var(--color-paper-soft);
  overflow-wrap: anywhere;
}

.keywords {
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

.keywords span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid rgba(255, 253, 248, 0.35);
  border-radius: var(--radius-pill);
  padding: 4px 11px;
  color: #edf7f1;
  font-size: 13px;
}

.keywords span.mastered {
  border-color: #88cbb9;
  background: rgba(36, 94, 83, 0.78);
  color: var(--color-paper-soft);
  font-weight: 700;
}

.keywords span.mastered i {
  font-style: normal;
  color: #88cbb9;
}

.voice-wave {
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 40px;
  margin-top: 22px;
}

.voice-wave i {
  width: 3px;
  height: 8px;
  border-radius: 2px;
  background: #cfe4d9;
}

.voice-wave.active i {
  background: #f2bb68;
  animation: wave 0.7s ease-in-out infinite alternate;
}

.voice-wave i:nth-child(3n) {
  animation-delay: 0.18s;
}
.voice-wave i:nth-child(4n) {
  animation-delay: 0.35s;
}

.practice-console {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  gap: 14px;
  background: var(--surface);
  padding: clamp(18px, 3.5vw, 40px);
}

.console-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 18px;
  border-bottom: 1px solid var(--line);
  padding-bottom: 16px;
}

.console-heading {
  min-width: 0;
}

.console-eyebrow {
  color: var(--cinnabar-text);
  font: 700 12px var(--font-mono);
  letter-spacing: 0.12em;
}

.console-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 6px 0 4px;
}

.console-title-row h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(22px, 2.5vw, 26px);
}

.turn-count-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  background: var(--paper);
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
}

.console-hint {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.console-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.console-toggle-btn {
  min-height: 44px;
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--paper);
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.console-toggle-btn.active {
  border-color: var(--jade);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
}

.tone-guide {
  padding: 14px 16px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-tint);
}

.tone-guide__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 12px;
  margin-bottom: 10px;
}

.tone-guide__head strong {
  color: var(--ink);
  font-size: 13px;
}

.tone-guide__head span {
  color: var(--muted);
  font-size: 12px;
}

.tone-guide__grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.tone-card {
  display: grid;
  gap: 4px;
  padding: 10px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--surface);
}

.tone-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.tone-mark {
  color: var(--jade);
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 700;
}

.tone-pitch {
  color: var(--cinnabar-text);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
}

.tone-card strong {
  color: var(--ink);
  font-size: 12px;
}

.tone-card small {
  color: var(--muted);
  font-size: 12px;
}

.turn-stage {
  flex: 1 1 auto;
  min-height: 220px;
  max-height: min(46vh, 460px);
  overflow-y: auto;
  padding: 14px 2px;
}

.practice-turn {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 84%;
  margin-bottom: 18px;
}

.practice-turn.student {
  margin-left: auto;
  flex-direction: row-reverse;
  text-align: right;
}

.practice-turn.system {
  max-width: 100%;
  border-left: 3px solid var(--gold);
  padding: 6px 12px;
  background: var(--paper);
  color: var(--ink);
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
}

.practice-turn img {
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--line);
}

.turn-content {
  min-width: 0;
}

.turn-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
}

.practice-turn.student .turn-meta {
  justify-content: flex-end;
}

.practice-turn small {
  display: block;
  color: var(--jade);
  font: 700 12px var(--font-mono);
  letter-spacing: 0.06em;
}

.practice-turn.student small {
  color: var(--cinnabar-text);
}

.turn-replay-cue {
  color: var(--jade);
  font-size: 11px;
  font-weight: 600;
}

.practice-turn p,
.tutor-reply-btn {
  margin: 4px 0 0;
  color: var(--ink);
  line-height: 1.75;
  overflow-wrap: anywhere;
}

.tutor-reply-btn {
  min-height: 44px;
  border: 0;
  padding: 4px 0;
  text-align: left;
  background: transparent;
  font: inherit;
  cursor: pointer;
}

.tutor-reply-btn:hover:not(:disabled) {
  color: var(--jade);
}

.turn-coaching-pinyin {
  font-size: 13px;
  color: var(--jade) !important;
}

.thinking {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--jade);
  font-size: 13px;
  font-weight: 700;
}

.thinking-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--jade);
  animation: fade 0.9s ease-in-out infinite alternate;
}

.console-cards {
  display: grid;
  gap: 10px;
}

.coaching-banner {
  display: grid;
  gap: 8px;
  padding: 12px 14px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-sm);
  background: var(--color-success-soft);
  color: var(--ink);
  font-size: 13px;
}

.coaching-banner__head strong {
  color: var(--color-jade-hover);
  font-size: 13px;
}

.coaching-banner__pinyin {
  margin: 0;
  color: var(--color-jade-hover);
  font-weight: 600;
}

.coaching-banner__tips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.coaching-banner__label {
  color: var(--ink);
  font-size: 12px;
  font-weight: 700;
}

.coaching-banner__replies {
  display: grid;
  gap: 6px;
}

.suggested-reply-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.suggested-reply-chip {
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--color-jade-hover);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.suggested-reply-chip:hover {
  border-color: var(--jade);
  background: var(--color-paper-soft);
}

.prompt-guide-card {
  padding: 12px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-paper-tint);
  color: var(--ink);
  font-size: 13px;
}

.prompt-guide-card strong {
  display: block;
  margin-bottom: 2px;
  color: var(--ink);
  font-size: 13px;
}

.prompt-guide-card p {
  margin: 0;
  color: var(--muted);
}

.speech-fallback-notice {
  padding: 10px 14px;
  border: 1px solid var(--gold);
  border-radius: var(--radius-sm);
  background: var(--color-gold-soft);
  color: var(--ink);
  font-size: 13px;
}

.speech-fallback-notice strong {
  display: block;
  margin-bottom: 2px;
  color: var(--cinnabar-text);
}

.speech-fallback-notice p {
  margin: 0;
  color: var(--muted);
}

.keyword-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.keyword-chips__label {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}

.keyword-chip {
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--paper);
  color: var(--ink);
  font-size: 13px;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.keyword-chip:hover {
  border-color: var(--jade);
  color: var(--jade);
}

.keyword-chip.mastered {
  border-color: var(--jade);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-weight: 700;
}

.voice-composer {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  border-top: 1px solid var(--line);
  padding-top: 14px;
}

.microphone {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 48px;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--jade);
  border-radius: var(--radius-pill);
  color: var(--jade);
  background: var(--surface);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.microphone:disabled {
  border-color: var(--line);
  color: var(--muted);
  background: var(--paper);
  opacity: 0.65;
  cursor: not-allowed;
}

.microphone.listening {
  border-color: var(--cinnabar);
  color: var(--color-paper-soft);
  background: var(--cinnabar);
  animation: fade 0.6s ease-in-out infinite alternate;
}

.voice-composer :deep(.el-button--primary) {
  min-height: 44px;
  border-color: var(--color-jade);
  border-radius: var(--radius-sm);
  background: var(--color-jade);
  color: var(--color-paper-soft);
}

.voice-composer :deep(.el-button--primary:hover:not(:disabled)) {
  border-color: var(--color-jade-hover);
  background: var(--color-jade-hover);
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}
@keyframes ring-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 6px rgba(136, 203, 185, 0.22);
  }
  50% {
    box-shadow: 0 0 0 12px rgba(136, 203, 185, 0.08);
  }
}
@keyframes wave {
  to {
    height: 32px;
  }
}
@keyframes fade {
  to {
    opacity: 0.5;
  }
}

@media (max-width: 1040px) {
  .room-grid {
    grid-template-columns: 1fr;
  }

  .avatar-stage {
    min-height: 340px;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }

  .tone-guide__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .turn-stage {
    max-height: 460px;
  }
}

@media (max-width: 640px) {
  .practice-console {
    padding: 16px 12px;
  }

  .tone-guide__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .practice-turn {
    max-width: 96%;
  }

  .voice-composer {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .voice-composer :deep(.el-button--primary) {
    grid-column: 1 / -1;
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-btn,
  .audio-control-btn,
  .audio-status-ring,
  .avatar-frame,
  .console-toggle-btn,
  .suggested-reply-chip,
  .keyword-chip {
    transition: none;
  }

  .orbital,
  .avatar-ring-wrap.speaking .audio-status-ring,
  .avatar-ring-wrap.listening .audio-status-ring,
  .avatar-ring-wrap.thinking .audio-status-ring,
  .voice-wave.active i,
  .thinking-dot,
  .microphone.listening {
    animation: none;
  }
}
</style>
