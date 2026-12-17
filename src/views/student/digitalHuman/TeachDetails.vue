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
        ttsUnsupported: '当前浏览器不支持语音朗读'
      },
      fallback: {
        title: '当前浏览器不支持语音识别输入',
        body: '你可以直接在下方输入中文或点击关键词快捷填入，仍可使用自动朗读与语速调节来跟读练习。'
      },
      chips: {
        label: '点击关键词填入表达'
      },
      coaching: {
        pinyinLabel: '拼音参考',
        tipLabel: '表达提示'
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
        ttsUnsupported: 'Speech synthesis is unavailable in this browser'
      },
      fallback: {
        title: 'Voice input is unavailable in this browser',
        body: 'Type your Chinese reply below or tap a keyword chip to practise—Web Speech audio playback and speed controls remain ready.'
      },
      chips: {
        label: 'Tap a keyword to insert'
      },
      coaching: {
        pinyinLabel: 'Pinyin',
        tipLabel: 'Coaching tip'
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

const statusLabel = computed(() => {
  if (speaking.value) return lt('status.speaking')
  if (listening.value) return lt('status.listening')
  if (sending.value) return lt('status.thinking')
  return lt('status.ready')
})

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
      <button
        type="button"
        class="back-btn"
        @click="router.push('/student/chatTurn')"
      >
        {{ t('digitalHuman.backToLab') }}
      </button>

      <div class="room-status" role="status" aria-live="polite">
        <span
          class="live-dot"
          :class="{ speaking, listening, thinking: sending }"
          aria-hidden="true"
        ></span>
        <strong>{{ t('digitalHuman.assistantName') }}</strong>
        <span class="status-pill">{{ statusLabel }}</span>
        <small>{{
          session?.provider === 'external'
            ? t('digitalHuman.providerExternal')
            : t('digitalHuman.providerLocal')
        }}</small>
      </div>

      <div class="speech-controls">
        <label class="rate-picker">
          <span>{{ lt('controls.rateLabel') }}</span>
          <select
            v-model.number="speechRate"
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
          ■ {{ lt('controls.stopAudio') }}
        </button>
        <button
          v-else
          type="button"
          class="audio-control-btn"
          :disabled="!canSpeak || !lastTutorTurn"
          :title="canSpeak ? undefined : lt('controls.ttsUnsupported')"
          @click="lastTutorTurn && speak(lastTutorTurn.content)"
        >
          ▶ {{ lt('controls.replayLast') }}
        </button>

        <el-switch
          v-model="autoSpeak"
          :disabled="!canSpeak"
          :active-text="t('digitalHuman.autoSpeak')"
        />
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
        <div class="orbital orbital-one" aria-hidden="true"></div>
        <div class="orbital orbital-two" aria-hidden="true"></div>
        <div class="avatar-frame" :class="{ speaking, listening }">
          <img :src="teacherAvatar" :alt="t('digitalHuman.assistantAlt')" />
        </div>
        <p class="stage-eyebrow">{{ t('digitalHuman.assistantSubtitle') }}</p>
        <h1>{{ session.title }}</h1>
        <div class="keywords">
          <span v-for="keyword in session.keywords" :key="keyword">{{
            keyword
          }}</span>
        </div>
        <div
          class="voice-wave"
          :class="{ active: speaking || sending || listening }"
          aria-hidden="true"
        >
          <i v-for="index in 14" :key="index"></i>
        </div>
        <p class="stage-live-state" aria-live="polite">{{ statusLabel }}</p>
      </section>

      <section class="practice-console">
        <header>
          <div>
            <span>{{ t('digitalHuman.livePracticeEyebrow') }}</span>
            <h2>{{ t('digitalHuman.practiceTitle') }}</h2>
          </div>
          <p>{{ t('digitalHuman.tapToSpeakHint') }}</p>
        </header>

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
              <small>
                {{
                  turn.speaker === 'student'
                    ? t('digitalHuman.speakers.student')
                    : turn.speaker === 'tutor'
                      ? t('digitalHuman.speakers.tutor')
                      : t('digitalHuman.speakers.system')
                }}
              </small>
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
              <p v-else>{{ turn.content }}</p>
              <p
                v-if="turn.coaching?.pinyin"
                lang="zh-Latn"
                class="turn-coaching-pinyin"
              >
                {{ lt('coaching.pinyinLabel') }}: {{ turn.coaching.pinyin }}
              </p>
            </div>
          </article>
          <div v-if="sending" class="thinking">
            {{ t('digitalHuman.thinking') }}
          </div>
        </div>

        <div
          v-if="latestCoaching?.tips"
          class="coaching-banner"
          role="status"
          aria-live="polite"
        >
          <strong>{{ lt('coaching.tipLabel') }}:</strong>
          <span>
            {{
              Array.isArray(latestCoaching.tips)
                ? latestCoaching.tips.join(' · ')
                : latestCoaching.tips
            }}
          </span>
        </div>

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
          <span>{{ lt('chips.label') }}:</span>
          <button
            v-for="keyword in session.keywords"
            :key="keyword"
            type="button"
            class="keyword-chip"
            @click="insertKeyword(keyword)"
          >
            + {{ keyword }}
          </button>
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
            {{
              listening
                ? t('digitalHuman.micRecording')
                : t('digitalHuman.micIdle')
            }}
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
  --paper: var(--color-paper, #f5f1e8);
  --surface: var(--color-surface, #fffdf7);
  --ink: var(--color-ink, #102a2f);
  --jade: var(--color-jade, #2b665a);
  --cinnabar: var(--color-cinnabar, #b64738);
  --cinnabar-text: #8f2d20;
  --gold: var(--color-gold, #b88a3b);
  --muted: #435658;
  --line: var(--color-line-strong, rgba(16, 42, 47, 0.24));
  min-width: 0;
  min-height: calc(100vh - 72px);
  color: var(--ink);
  background:
    radial-gradient(
      circle at 12% 18%,
      rgba(184, 138, 59, 0.08),
      transparent 32%
    ),
    radial-gradient(
      circle at 86% 80%,
      rgba(43, 102, 90, 0.07),
      transparent 28%
    ),
    var(--paper);
  font-family: var(--font-body, 'Noto Serif SC', 'Source Han Serif SC', serif);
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

.back-btn {
  min-height: 44px;
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 8px 14px;
  color: var(--ink);
  background: var(--paper);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.back-btn:focus-visible,
.microphone:focus-visible,
.tutor-reply-btn:focus-visible,
.audio-control-btn:focus-visible,
.keyword-chip:focus-visible,
.rate-picker select:focus-visible {
  outline: 3px solid var(--color-focus, #1769d2);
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
  font: 700 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.08em;
}

.status-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--color-success-soft, #e4f0ea);
  color: var(--jade);
  font-size: 12px;
  font-weight: 700;
}

.live-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--jade);
  box-shadow: 0 0 0 4px rgba(43, 102, 90, 0.16);
}

.live-dot.speaking,
.live-dot.listening {
  background: var(--cinnabar);
  box-shadow: 0 0 0 5px rgba(182, 71, 56, 0.22);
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
  border-radius: 6px;
  background: var(--surface);
  color: var(--ink);
  font-size: 13px;
}

.audio-control-btn {
  min-height: 44px;
  padding: 8px 14px;
  border: 1px solid var(--jade);
  border-radius: 999px;
  background: var(--surface);
  color: var(--jade);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.audio-control-btn--stop {
  border-color: var(--cinnabar);
  background: var(--color-danger-soft, #f8e9e5);
  color: var(--cinnabar-text);
}

.audio-control-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  border-color: var(--line);
  color: var(--muted);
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
  color: #fffdf7;
  background: #173d39;
}

.avatar-frame {
  z-index: 1;
  width: clamp(140px, 18vw, 220px);
  overflow: hidden;
  border: 2px solid rgba(255, 253, 247, 0.45);
  border-radius: 50%;
  padding: 10px;
  background: rgba(255, 253, 247, 0.08);
  box-shadow: 0 0 50px rgba(16, 42, 47, 0.35);
  aspect-ratio: 1;
  transition:
    box-shadow 0.25s ease,
    border-color 0.25s ease;
}

.avatar-frame.speaking {
  border-color: #f2bb68;
  box-shadow: 0 0 0 8px rgba(242, 187, 104, 0.24);
}

.avatar-frame.listening {
  border-color: #9be3cd;
  box-shadow: 0 0 0 8px rgba(155, 227, 205, 0.24);
}

.avatar-frame img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.orbital {
  position: absolute;
  border: 1px solid rgba(255, 253, 247, 0.16);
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
  font: 700 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.12em;
}

.avatar-stage h1 {
  z-index: 1;
  margin: 0;
  font-family: var(--font-display, Georgia, serif);
  font-size: clamp(22px, 3vw, 36px);
  color: #fffdf7;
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
  border: 1px solid rgba(255, 253, 247, 0.35);
  border-radius: 999px;
  padding: 4px 11px;
  color: #edf7f1;
  font-size: 13px;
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

.stage-live-state {
  z-index: 1;
  margin: 8px 0 0;
  color: #edf7f1;
  font-size: 13px;
  font-weight: 700;
}

.practice-console {
  display: grid;
  min-width: 0;
  min-height: 0;
  grid-template-rows: auto 1fr auto auto auto auto;
  background: var(--surface);
  padding: clamp(18px, 3.5vw, 40px);
}

.practice-console > header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 18px;
  border-bottom: 1px solid var(--line);
  padding-bottom: 16px;
}

.practice-console header span {
  color: var(--cinnabar-text);
  font: 700 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.12em;
}

.practice-console header h2 {
  margin: 6px 0 0;
  font-family: var(--font-display, Georgia, serif);
  font-size: 26px;
}

.practice-console header p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.turn-stage {
  max-height: min(46vh, 460px);
  overflow-y: auto;
  padding: 22px 2px;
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
  border-radius: 0 6px 6px 0;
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

.practice-turn small {
  display: block;
  color: var(--jade);
  font: 700 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.06em;
}

.practice-turn.student small {
  color: var(--cinnabar-text);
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
  color: var(--jade);
  font-size: 13px;
  font-weight: 700;
  animation: fade 1.1s ease-in-out infinite alternate;
}

.coaching-banner {
  margin-top: 8px;
  padding: 10px 14px;
  border: 1px solid var(--jade);
  border-radius: 8px;
  background: var(--color-success-soft, #e4f0ea);
  color: var(--ink);
  font-size: 13px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.speech-fallback-notice {
  margin-top: 10px;
  padding: 10px 14px;
  border: 1px solid var(--gold);
  border-radius: 8px;
  background: #fbf5e6;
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
  margin-top: 10px;
}

.keyword-chips span {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}

.keyword-chip {
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  color: var(--ink);
  font-size: 13px;
  cursor: pointer;
}

.keyword-chip:hover {
  border-color: var(--jade);
  color: var(--jade);
}

.voice-composer {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  border-top: 1px solid var(--line);
  padding-top: 14px;
}

.microphone {
  min-width: 48px;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--jade);
  border-radius: 999px;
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
  color: #fffdf7;
  background: var(--cinnabar);
  animation: fade 0.6s ease-in-out infinite alternate;
}

.voice-composer :deep(.el-button--primary) {
  min-height: 44px;
  border-color: var(--ink);
  background: var(--ink);
  color: #fffdf7;
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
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

@media (max-width: 900px) {
  .room-grid {
    grid-template-columns: 1fr;
  }

  .avatar-stage {
    min-height: 340px;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }

  .turn-stage {
    max-height: 460px;
  }
}

@media (max-width: 600px) {
  .practice-console {
    padding: 16px 12px;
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
  .orbital,
  .voice-wave.active i,
  .thinking,
  .microphone.listening {
    animation: none;
  }
}
</style>
