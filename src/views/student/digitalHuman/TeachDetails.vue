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
const session = ref(null)
const loading = ref(true)
const sending = ref(false)
const listening = ref(false)
const autoSpeak = ref(true)
const message = ref('')
const errorMessage = ref('')
const transcript = ref(null)
const stage = ref(null)

const SpeechRecognition =
  typeof window === 'undefined'
    ? null
    : window.SpeechRecognition || window.webkitSpeechRecognition
const canListen = computed(() => Boolean(SpeechRecognition))

const localizedError = (error, fallbackKey) =>
  locale.value === 'zh' && error?.response?.data?.msg
    ? error.response.data.msg
    : t(fallbackKey)

async function scrollToBottom() {
  await nextTick()
  stage.value?.scrollTo({ top: stage.value.scrollHeight, behavior: 'smooth' })
}

function speak(text) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'zh-CN'
  utterance.rate = 0.86
  utterance.pitch = 1.02
  window.speechSynthesis.speak(utterance)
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
  if (!content || sending.value || !session.value) return
  sending.value = true
  message.value = ''
  try {
    const data = await sendDialogueMessage(session.value.id, content)
    session.value.turns.push(...data.turns)
    session.value.provider = data.provider
    await scrollToBottom()
    const tutorReply = data.turns.findLast((turn) => turn.speaker === 'tutor')
    if (autoSpeak.value && tutorReply) speak(tutorReply.content)
  } catch (error) {
    message.value = content
    ElMessage.error(localizedError(error, 'digitalHuman.messages.sendFailed'))
  } finally {
    sending.value = false
  }
}

function startListening() {
  if (!SpeechRecognition || listening.value) return
  transcript.value = new SpeechRecognition()
  transcript.value.lang = 'zh-CN'
  transcript.value.interimResults = false
  transcript.value.maxAlternatives = 1
  transcript.value.onstart = () => {
    listening.value = true
  }
  transcript.value.onresult = (event) => {
    message.value = event.results[0][0].transcript
  }
  transcript.value.onerror = () => {
    ElMessage.info(t('digitalHuman.messages.speechUnrecognized'))
  }
  transcript.value.onend = () => {
    listening.value = false
    transcript.value = null
  }
  transcript.value.start()
}

onMounted(loadSession)
onBeforeUnmount(() => {
  transcript.value?.abort()
  window.speechSynthesis?.cancel()
})
</script>

<template>
  <div class="immersion-room">
    <header class="room-header">
      <button type="button" @click="router.push('/student/chatTurn')">
        {{ t('digitalHuman.backToLab') }}
      </button>
      <div class="room-status">
        <span class="live-dot" aria-hidden="true"></span>
        <strong>{{ t('digitalHuman.assistantName') }}</strong>
        <small>{{
          session?.provider === 'external'
            ? t('digitalHuman.providerExternal')
            : t('digitalHuman.providerLocal')
        }}</small>
      </div>
      <el-switch
        v-model="autoSpeak"
        :active-text="t('digitalHuman.autoSpeak')"
      />
    </header>

    <el-skeleton v-if="loading" class="room-loading" :rows="10" animated />
    <el-result v-else-if="errorMessage" icon="error" :title="errorMessage">
      <template #extra>
        <el-button type="primary" @click="loadSession">{{
          t('digitalHuman.reenter')
        }}</el-button>
      </template>
    </el-result>
    <div v-else class="room-grid">
      <section class="avatar-stage">
        <div class="orbital orbital-one" aria-hidden="true"></div>
        <div class="orbital orbital-two" aria-hidden="true"></div>
        <div class="avatar-frame">
          <img :src="teacherAvatar" :alt="t('digitalHuman.assistantAlt')" />
        </div>
        <p>{{ t('digitalHuman.assistantSubtitle') }}</p>
        <h1>{{ session.title }}</h1>
        <div class="keywords">
          <span v-for="keyword in session.keywords" :key="keyword">{{
            keyword
          }}</span>
        </div>
        <div class="voice-wave" :class="{ active: sending }" aria-hidden="true">
          <i v-for="index in 14" :key="index"></i>
        </div>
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
            <div>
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
                :aria-label="t('digitalHuman.speakAgainLabel')"
                @click="speak(turn.content)"
              >
                {{ turn.content }}
              </button>
              <p v-else>{{ turn.content }}</p>
            </div>
          </article>
          <div v-if="sending" class="thinking">
            {{ t('digitalHuman.thinking') }}
          </div>
        </div>

        <form class="voice-composer" @submit.prevent="send">
          <button
            class="microphone"
            type="button"
            :disabled="!canListen"
            :class="{ listening }"
            :aria-label="
              canListen
                ? t('digitalHuman.micTitleSupported')
                : t('digitalHuman.micTitleUnsupported')
            "
            :title="
              canListen
                ? t('digitalHuman.micTitleSupported')
                : t('digitalHuman.micTitleUnsupported')
            "
            @click="startListening"
          >
            {{
              listening
                ? t('digitalHuman.micRecording')
                : t('digitalHuman.micIdle')
            }}
          </button>
          <el-input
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
  --night: #071d24;
  --mint: #75d7bd;
  --warm: #f2bb68;
  min-width: 0;
  min-height: calc(100vh - 72px);
  color: #edf8f4;
  background:
    radial-gradient(
      circle at 18% 28%,
      rgba(117, 215, 189, 0.14),
      transparent 28%
    ),
    radial-gradient(
      circle at 82% 78%,
      rgba(242, 187, 104, 0.1),
      transparent 24%
    ),
    var(--night);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', serif;
}

.room-header {
  display: grid;
  align-items: center;
  grid-template-columns: 1fr auto 1fr;
  gap: 20px;
  border-bottom: 1px solid rgba(237, 248, 244, 0.13);
  padding: 14px clamp(18px, 4vw, 48px);
}

.room-header > button {
  justify-self: start;
  min-height: 44px;
  border: 0;
  padding: 8px 4px;
  color: #b6cbc4;
  background: transparent;
  cursor: pointer;
}

.room-header > button:focus-visible,
.microphone:focus-visible,
.tutor-reply-btn:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 2px;
}

.room-header :deep(.el-switch) {
  justify-self: end;
}

.room-status {
  display: flex;
  align-items: center;
  gap: 9px;
}

.room-status small {
  color: var(--mint);
  font:
    9px ui-monospace,
    monospace;
  letter-spacing: 0.13em;
}

.live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--mint);
  box-shadow: 0 0 0 5px rgba(117, 215, 189, 0.12);
}

.room-loading {
  padding: 70px;
}

.room-grid {
  display: grid;
  min-width: 0;
  min-height: calc(100vh - 132px);
  grid-template-columns: minmax(260px, 0.82fr) minmax(0, 1.18fr);
}

.avatar-stage {
  position: relative;
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid rgba(237, 248, 244, 0.13);
  padding: 42px 24px;
  text-align: center;
}

.avatar-frame {
  z-index: 1;
  width: clamp(150px, 20vw, 250px);
  overflow: hidden;
  border: 1px solid rgba(117, 215, 189, 0.5);
  border-radius: 50%;
  padding: 12px;
  background: rgba(117, 215, 189, 0.06);
  box-shadow: 0 0 70px rgba(117, 215, 189, 0.14);
  aspect-ratio: 1;
}

.avatar-frame img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.orbital {
  position: absolute;
  border: 1px solid rgba(117, 215, 189, 0.16);
  border-radius: 50%;
  animation: rotate 26s linear infinite;
}

.orbital::after {
  position: absolute;
  top: 8%;
  left: 16%;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--warm);
  content: '';
}

.orbital-one {
  width: 390px;
  height: 390px;
}

.orbital-two {
  width: 520px;
  height: 520px;
  animation-direction: reverse;
  animation-duration: 38s;
}

.avatar-stage > p {
  z-index: 1;
  margin: 24px 0 5px;
  color: var(--mint);
  font:
    10px ui-monospace,
    monospace;
  letter-spacing: 0.16em;
}

.avatar-stage h1 {
  z-index: 1;
  margin: 0;
  font-size: clamp(24px, 3.5vw, 42px);
  overflow-wrap: anywhere;
}

.keywords {
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 7px;
  margin-top: 16px;
}

.keywords span {
  border: 1px solid rgba(237, 248, 244, 0.25);
  padding: 4px 9px;
  color: #b9cbc6;
  font-size: 12px;
}

.voice-wave {
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 42px;
  margin-top: 24px;
}

.voice-wave i {
  width: 2px;
  height: 8px;
  background: var(--mint);
}

.voice-wave.active i {
  animation: wave 0.8s ease-in-out infinite alternate;
}

.voice-wave i:nth-child(3n) {
  animation-delay: 0.2s;
}
.voice-wave i:nth-child(4n) {
  animation-delay: 0.4s;
}

.practice-console {
  display: grid;
  min-width: 0;
  min-height: 0;
  grid-template-rows: auto 1fr auto;
  padding: clamp(20px, 4vw, 50px);
}

.practice-console > header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 18px;
  border-bottom: 1px solid rgba(237, 248, 244, 0.13);
  padding-bottom: 20px;
}

.practice-console header span {
  color: var(--warm);
  font:
    9px ui-monospace,
    monospace;
  letter-spacing: 0.17em;
}

.practice-console header h2 {
  margin: 6px 0 0;
  font-size: 27px;
}

.practice-console header p {
  margin: 0;
  color: #91a59f;
  font-size: 12px;
}

.turn-stage {
  max-height: calc(100vh - 330px);
  overflow-y: auto;
  padding: 28px 2px;
}

.practice-turn {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 82%;
  margin-bottom: 20px;
}

.practice-turn.student {
  margin-left: auto;
  flex-direction: row-reverse;
  text-align: right;
}

.practice-turn.system {
  max-width: 100%;
  border-left: 2px solid var(--warm);
  padding: 4px 12px;
  color: #9baea8;
}

.practice-turn img {
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 50%;
  object-fit: cover;
}

.practice-turn small {
  display: block;
  color: var(--mint);
  font:
    9px ui-monospace,
    monospace;
  letter-spacing: 0.1em;
}

.practice-turn p,
.tutor-reply-btn {
  margin: 5px 0 0;
  color: #e5f1ed;
  line-height: 1.8;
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

.thinking {
  color: var(--mint);
  font-size: 12px;
  animation: fade 1.1s ease-in-out infinite alternate;
}

.voice-composer {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 9px;
  border-top: 1px solid rgba(237, 248, 244, 0.13);
  padding-top: 16px;
}

.microphone {
  width: 44px;
  height: 44px;
  border: 1px solid rgba(117, 215, 189, 0.5);
  border-radius: 50%;
  color: var(--mint);
  background: transparent;
  cursor: pointer;
}

.microphone.listening {
  color: var(--night);
  background: var(--warm);
  animation: fade 0.6s ease-in-out infinite alternate;
}

.voice-composer :deep(.el-textarea__inner) {
  color: #e5f1ed;
  border-color: rgba(237, 248, 244, 0.2);
  background: rgba(255, 255, 255, 0.045);
  box-shadow: none;
}

.voice-composer :deep(.el-button--primary) {
  min-height: 44px;
  border-color: var(--mint);
  background: var(--mint);
  color: var(--night);
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}
@keyframes wave {
  to {
    height: 34px;
  }
}
@keyframes fade {
  to {
    opacity: 0.45;
  }
}

@media (max-width: 900px) {
  .room-header {
    grid-template-columns: 1fr auto;
  }

  .room-status {
    display: none;
  }

  .room-grid {
    grid-template-columns: 1fr;
  }

  .avatar-stage {
    min-height: 400px;
    border-right: 0;
    border-bottom: 1px solid rgba(237, 248, 244, 0.13);
  }

  .turn-stage {
    max-height: 560px;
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
