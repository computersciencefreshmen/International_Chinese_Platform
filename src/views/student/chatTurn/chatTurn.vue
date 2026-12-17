<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref
} from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  createDialogue,
  getDialogue,
  getDialogues,
  sendDialogueMessage
} from '@/api/platform'
import request from '@/utils/request'

const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()
const { t: lt } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      starters: {
        eyebrow: '主题 / HSK 快速开场',
        hint: '点击卡片即可按对应级别和关键词生成情景对话',
        launch: '开始此场景'
      },
      coaching: {
        toggleOn: '拼音与辅导：开',
        toggleOff: '拼音与辅导：关',
        title: '学习辅导与关键词追踪',
        pinyinLabel: '助教回复拼音',
        tipsLabel: '表达建议',
        repliesLabel: '推荐接话（点击填入）',
        keywordsLabel: '目标关键词',
        fallbackHint:
          '发送一句中文回复后，这里会实时展示拼音、表达提示与推荐接话。',
        masteredPrefix: '已使用'
      },
      chips: {
        label: '快捷短语（点击插入）',
        politeAsk: '请问……',
        wouldLike: '我想要……',
        repeatPlease: '可以再说一遍吗？'
      },
      audio: {
        stop: '停止朗读',
        unsupported: '当前浏览器不支持语音朗读'
      },
      session: {
        deleteButton: '删除对话',
        deleteAria: '删除对话：{title}',
        deleteTitle: '删除这条对话记录？',
        deleteBody:
          '删除“{title}”后，该对话的所有轮次记录将被永久移除，无法恢复。',
        deleteConfirm: '确认删除',
        deleteCancel: '保留',
        deleted: '对话记录已删除',
        deleteFailed: '暂时无法删除该对话，请稍后重试'
      }
    },
    en: {
      starters: {
        eyebrow: 'TOPIC & HSK STARTERS',
        hint: 'Pick a starter scene to populate keywords and begin right away',
        launch: 'Start scene'
      },
      coaching: {
        toggleOn: 'Pinyin & coaching: On',
        toggleOff: 'Pinyin & coaching: Off',
        title: 'Coaching & keyword progress',
        pinyinLabel: 'Tutor reply pinyin',
        tipsLabel: 'Coaching tips',
        repliesLabel: 'Suggested replies (tap to insert)',
        keywordsLabel: 'Target keywords',
        fallbackHint:
          'Send a Chinese reply to unlock real-time pinyin, coaching tips, and suggested follow-ups.',
        masteredPrefix: 'Used'
      },
      chips: {
        label: 'Quick-insert phrases',
        politeAsk: '请问……',
        wouldLike: '我想要……',
        repeatPlease: '可以再说一遍吗？'
      },
      audio: {
        stop: 'Stop audio',
        unsupported: 'Audio playback is unavailable in this browser'
      },
      session: {
        deleteButton: 'Delete',
        deleteAria: 'Delete dialogue: {title}',
        deleteTitle: 'Delete this dialogue?',
        deleteBody:
          'Deleting “{title}” permanently removes all turns in this practice session.',
        deleteConfirm: 'Delete',
        deleteCancel: 'Keep',
        deleted: 'Dialogue session deleted',
        deleteFailed: 'Could not delete dialogue. Please try again.'
      }
    }
  }
})

const starterScenarios = [
  {
    id: 'hsk1-tea',
    level: 'HSK 1',
    title: { zh: '茶馆点单日常', en: 'Tea House Order' },
    summary: {
      zh: '练习点饮品、问温度与结账',
      en: 'Order drinks & settle bill'
    },
    keywords: ['茶', '热茶', '结账']
  },
  {
    id: 'hsk2-metro',
    level: 'HSK 2',
    title: { zh: '地铁问路确认', en: 'Metro Directions' },
    summary: {
      zh: '询问站点、听懂左右转',
      en: 'Ask directions & confirm turns'
    },
    keywords: ['地铁', '请问', '左转']
  },
  {
    id: 'hsk3-clinic',
    level: 'HSK 3',
    title: { zh: '医院挂号沟通', en: 'Clinic Check-in' },
    summary: { zh: '描述症状并完成挂号', en: 'Describe symptoms & register' },
    keywords: ['医院', '挂号', '发烧']
  },
  {
    id: 'hsk4-work',
    level: 'HSK 4',
    title: { zh: '项目进度讨论', en: 'Project Meeting' },
    summary: { zh: '同步计划、协调时间安排', en: 'Align plans & schedule' },
    keywords: ['会议', '项目', '安排']
  }
]

const sessions = ref([])
const activeSession = ref(null)
const loading = ref(true)
const dialogueLoading = ref(false)
const generating = ref(false)
const sending = ref(false)
const deletingId = ref('')
const errorMessage = ref('')
const input = ref('')
const dialogueBody = ref(null)
const composerInput = ref(null)
const showCoaching = ref(true)
const latestCoaching = ref(null)
const speakingTurnId = ref('')
const createForm = reactive({ title: '', keywords: ['', '', ''] })

const canSpeak =
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof window.SpeechSynthesisUtterance !== 'undefined'

const localizedError = (error, fallbackKey) =>
  locale.value === 'zh' && error?.response?.data?.msg
    ? error.response.data.msg
    : t(fallbackKey)

const studentUsedKeywords = computed(() => {
  const keywords = activeSession.value?.keywords || []
  const studentText = (activeSession.value?.turns || [])
    .filter((turn) => turn.speaker === 'student')
    .map((turn) => turn.content)
    .join('\n')

  const matchedFromCoaching = Array.isArray(
    latestCoaching.value?.matchedKeywords
  )
    ? latestCoaching.value.matchedKeywords
    : []

  return new Set([
    ...keywords.filter((keyword) => studentText.includes(keyword)),
    ...matchedFromCoaching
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

const quickInsertChips = computed(() => {
  const base = [...(activeSession.value?.keywords || [])]
  if (suggestedRepliesList.value.length === 0) {
    base.push(
      lt('chips.politeAsk'),
      lt('chips.wouldLike'),
      lt('chips.repeatPlease')
    )
  }
  return [...new Set(base)]
})

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

function stopSpeaking() {
  if (canSpeak) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Ignore synthesis cancel errors in headless browsers.
    }
  }
  speakingTurnId.value = ''
}

async function scrollToBottom() {
  await nextTick()
  dialogueBody.value?.scrollTo({
    top: dialogueBody.value.scrollHeight,
    behavior: 'smooth'
  })
}

async function loadSession(sessionId) {
  if (!sessionId) return
  stopSpeaking()
  dialogueLoading.value = true
  try {
    activeSession.value = await getDialogue(sessionId)
    const lastTutorCoaching =
      activeSession.value?.turns
        ?.slice()
        .reverse()
        .find((turn) => turn.speaker === 'tutor' && turn.coaching)?.coaching ||
      null
    latestCoaching.value = lastTutorCoaching
    await router.replace({ query: { ...route.query, dialogueId: sessionId } })
    await scrollToBottom()
  } catch (error) {
    ElMessage.error(
      localizedError(error, 'chatTurn.messages.loadDialogueError')
    )
  } finally {
    dialogueLoading.value = false
  }
}

async function loadSessions() {
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await getDialogues({ page: 1, pageSize: 50 })
    sessions.value = data.items
    const requested = route.query.dialogueId
    const initial =
      sessions.value.find((item) => item.id === requested) || sessions.value[0]
    if (initial) {
      await loadSession(initial.id)
    } else {
      activeSession.value = null
      latestCoaching.value = null
    }
  } catch (error) {
    errorMessage.value = localizedError(
      error,
      'chatTurn.messages.loadHistoryError'
    )
  } finally {
    loading.value = false
  }
}

async function generateDialogue() {
  const keywords = createForm.keywords
    .map((item) => item.trim())
    .filter(Boolean)
  if (keywords.length < 1) {
    ElMessage.warning(t('chatTurn.messages.keywordRequired'))
    return
  }
  if (new Set(keywords).size !== keywords.length) {
    ElMessage.warning(t('chatTurn.messages.keywordDuplicate'))
    return
  }

  generating.value = true
  stopSpeaking()
  try {
    const session = await createDialogue({
      keywords,
      ...(createForm.title.trim() ? { title: createForm.title.trim() } : {})
    })
    activeSession.value = session
    latestCoaching.value = null
    sessions.value.unshift({ ...session, turnCount: session.turns.length })
    createForm.title = ''
    createForm.keywords = ['', '', '']
    await router.replace({ query: { dialogueId: session.id } })
    await scrollToBottom()
    ElMessage.success(t('chatTurn.messages.created'))
  } catch (error) {
    ElMessage.error(localizedError(error, 'chatTurn.messages.createFailed'))
  } finally {
    generating.value = false
  }
}

async function launchStarter(starter) {
  if (generating.value) return
  createForm.title = starter.title[locale.value] || starter.title.zh
  createForm.keywords = [
    starter.keywords[0] || '',
    starter.keywords[1] || '',
    starter.keywords[2] || ''
  ]
  await generateDialogue()
}

function insertChip(text) {
  if (!text) return
  const clean = text.replace(/……$/, '')
  const current = input.value
  input.value = current
    ? current.endsWith(' ') || current.endsWith('，')
      ? `${current}${clean}`
      : `${current}${clean}`
    : clean
  nextTick(() => {
    composerInput.value?.focus?.()
  })
}

async function sendMessage() {
  const message = input.value.trim()
  if (!message || !activeSession.value?.id || sending.value) return
  sending.value = true
  input.value = ''
  try {
    const data = await sendDialogueMessage(activeSession.value.id, message)
    const coaching =
      data?.coaching ||
      data?.turns?.findLast?.((turn) => turn.speaker === 'tutor')?.coaching ||
      null
    const incomingTurns = (data?.turns || []).map((turn) =>
      turn.speaker === 'tutor' && coaching ? { ...turn, coaching } : turn
    )
    activeSession.value.turns.push(...incomingTurns)
    activeSession.value.provider = data.provider
    if (coaching) {
      latestCoaching.value = coaching
    }
    const summary = sessions.value.find(
      (item) => item.id === activeSession.value.id
    )
    if (summary) {
      summary.lastMessage = data.turns.at(-1)?.content
      summary.turnCount = activeSession.value.turns.length
      summary.updatedAt = new Date().toISOString()
    }
    await scrollToBottom()
  } catch (error) {
    input.value = message
    ElMessage.error(localizedError(error, 'chatTurn.messages.sendFailed'))
  } finally {
    sending.value = false
  }
}

async function deleteSession(session) {
  if (!session?.id || deletingId.value) return
  try {
    await ElMessageBox.confirm(
      lt('session.deleteBody', { title: session.title }),
      lt('session.deleteTitle'),
      {
        confirmButtonText: lt('session.deleteConfirm'),
        cancelButtonText: lt('session.deleteCancel'),
        type: 'warning'
      }
    )
  } catch {
    return
  }

  deletingId.value = session.id
  stopSpeaking()
  try {
    await request({
      method: 'DELETE',
      url: `/dialogues/${session.id}`
    })
    sessions.value = sessions.value.filter((item) => item.id !== session.id)
    if (activeSession.value?.id === session.id) {
      const nextSession = sessions.value[0]
      if (nextSession) {
        await loadSession(nextSession.id)
      } else {
        activeSession.value = null
        latestCoaching.value = null
        const nextQuery = { ...route.query }
        delete nextQuery.dialogueId
        await router.replace({ query: nextQuery })
      }
    }
    ElMessage.success(lt('session.deleted'))
  } catch (error) {
    ElMessage.error(
      locale.value === 'zh' && error?.response?.data?.msg
        ? error.response.data.msg
        : lt('session.deleteFailed')
    )
  } finally {
    deletingId.value = ''
  }
}

function speak(content, turnId = '') {
  if (!canSpeak) {
    ElMessage.info(t('chatTurn.messages.speechUnsupported'))
    return
  }
  if (speakingTurnId.value && speakingTurnId.value === turnId) {
    stopSpeaking()
    return
  }
  try {
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(content)
    utterance.lang = 'zh-CN'
    utterance.rate = 0.88
    utterance.onstart = () => {
      speakingTurnId.value = turnId
    }
    utterance.onend = () => {
      if (speakingTurnId.value === turnId) speakingTurnId.value = ''
    }
    utterance.onerror = () => {
      if (speakingTurnId.value === turnId) speakingTurnId.value = ''
    }
    speakingTurnId.value = turnId
    window.speechSynthesis.speak(utterance)
  } catch {
    speakingTurnId.value = ''
  }
}

function openDigitalHuman() {
  const sessionId = activeSession.value?.id
  if (!sessionId) return
  stopSpeaking()
  router.push({
    path: '/student/digitalHuman',
    query: { dialogueId: sessionId }
  })
}

onMounted(loadSessions)
onBeforeUnmount(stopSpeaking)
</script>

<template>
  <div class="dialogue-studio">
    <aside class="session-rail" :aria-label="t('chatTurn.labTitle')">
      <header>
        <p>{{ t('chatTurn.labTitle') }}</p>
        <span>{{ t('chatTurn.labEyebrow') }}</span>
      </header>

      <el-skeleton v-if="loading" :rows="5" animated />
      <el-result v-else-if="errorMessage" icon="error" :title="errorMessage">
        <template #extra>
          <el-button link @click="loadSessions">{{
            t('chatTurn.retry')
          }}</el-button>
        </template>
      </el-result>
      <div v-else class="session-list">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="session-item"
          :class="{ active: activeSession?.id === session.id }"
        >
          <button
            type="button"
            class="session-select"
            :aria-current="
              activeSession?.id === session.id ? 'true' : undefined
            "
            @click="loadSession(session.id)"
          >
            <span>{{ formatDate(session.updatedAt) }}</span>
            <strong>{{ session.title }}</strong>
            <small>{{ session.keywords.join(' · ') }}</small>
          </button>
          <button
            type="button"
            class="session-delete"
            :disabled="deletingId === session.id"
            :aria-label="lt('session.deleteAria', { title: session.title })"
            :title="lt('session.deleteButton')"
            @click="deleteSession(session)"
          >
            ×
          </button>
        </div>
        <p v-if="sessions.length === 0" class="rail-empty">
          {{ t('chatTurn.emptyRail') }}
        </p>
      </div>
    </aside>

    <section class="studio-main" aria-labelledby="chat-turn-title">
      <section class="generator-panel">
        <div class="generator-copy">
          <span>{{ t('chatTurn.generatorEyebrow') }}</span>
          <h1 id="chat-turn-title">{{ t('chatTurn.generatorTitle') }}</h1>
          <p>{{ t('chatTurn.generatorDescription') }}</p>
        </div>
        <div class="generator-form">
          <el-input
            v-model="createForm.title"
            maxlength="160"
            :aria-label="t('chatTurn.titleLabel')"
            :placeholder="t('chatTurn.titlePlaceholder')"
          />
          <div class="keyword-row">
            <el-input
              v-for="(_, index) in createForm.keywords"
              :key="index"
              v-model="createForm.keywords[index]"
              :aria-label="
                t('chatTurn.keywordPlaceholder', { index: index + 1 })
              "
              :placeholder="
                t('chatTurn.keywordPlaceholder', { index: index + 1 })
              "
              maxlength="40"
              @keyup.enter="generateDialogue"
            />
          </div>
          <el-button
            type="primary"
            :loading="generating"
            @click="generateDialogue"
          >
            {{ t('chatTurn.generateButton') }}
          </el-button>
        </div>
      </section>

      <section class="starter-section" :aria-label="lt('starters.eyebrow')">
        <div class="starter-head">
          <span>{{ lt('starters.eyebrow') }}</span>
          <p>{{ lt('starters.hint') }}</p>
        </div>
        <div class="starter-grid">
          <button
            v-for="starter in starterScenarios"
            :key="starter.id"
            type="button"
            class="starter-card"
            :disabled="generating"
            @click="launchStarter(starter)"
          >
            <div class="starter-card__top">
              <span class="starter-level">{{ starter.level }}</span>
              <span class="starter-launch">{{ lt('starters.launch') }} →</span>
            </div>
            <strong>{{ starter.title[locale] || starter.title.en }}</strong>
            <p>{{ starter.summary[locale] || starter.summary.en }}</p>
            <small>{{ starter.keywords.join(' · ') }}</small>
          </button>
        </div>
      </section>

      <section class="conversation-panel">
        <header v-if="activeSession" class="conversation-header">
          <div class="conversation-title">
            <p>{{ activeSession.keywords.join(' / ') }}</p>
            <h2>{{ activeSession.title }}</h2>
          </div>
          <div class="conversation-tools">
            <span :class="['provider-badge', activeSession.provider]">
              {{
                activeSession.provider === 'external'
                  ? t('chatTurn.providerExternal')
                  : t('chatTurn.providerLocal')
              }}
            </span>
            <button
              type="button"
              class="tool-toggle"
              :aria-pressed="showCoaching"
              @click="showCoaching = !showCoaching"
            >
              {{
                showCoaching
                  ? lt('coaching.toggleOn')
                  : lt('coaching.toggleOff')
              }}
            </button>
            <el-button
              plain
              :disabled="!activeSession?.id"
              @click="openDigitalHuman"
            >
              {{ t('chatTurn.openImmersion') }}
            </el-button>
            <button
              type="button"
              class="delete-active-btn"
              :disabled="deletingId === activeSession.id"
              @click="deleteSession(activeSession)"
            >
              {{ lt('session.deleteButton') }}
            </button>
          </div>
        </header>

        <div
          v-if="dialogueLoading"
          class="conversation-state"
          aria-live="polite"
        >
          <el-skeleton :rows="6" animated />
        </div>
        <el-empty
          v-else-if="!activeSession"
          class="conversation-state"
          :description="t('chatTurn.emptyConversation')"
        />
        <template v-else>
          <div ref="dialogueBody" class="dialogue-body" aria-live="polite">
            <article
              v-for="turn in activeSession.turns"
              :key="turn.id"
              :class="['turn', turn.speaker]"
            >
              <span class="speaker-index">
                {{
                  turn.speaker === 'student'
                    ? t('chatTurn.speakers.student')
                    : turn.speaker === 'tutor'
                      ? t('chatTurn.speakers.tutor')
                      : t('chatTurn.speakers.system')
                }}
              </span>
              <div class="turn-body">
                <p>{{ turn.content }}</p>
                <p
                  v-if="showCoaching && turn.coaching?.pinyin"
                  lang="zh-Latn"
                  class="turn-pinyin"
                >
                  {{ turn.coaching.pinyin }}
                </p>
                <button
                  v-if="turn.speaker === 'tutor'"
                  type="button"
                  class="speak-button"
                  :disabled="!canSpeak"
                  :title="canSpeak ? undefined : lt('audio.unsupported')"
                  @click="speak(turn.content, turn.id)"
                >
                  {{
                    speakingTurnId === turn.id
                      ? lt('audio.stop')
                      : t('chatTurn.speakButton')
                  }}
                </button>
              </div>
            </article>
            <div v-if="sending" class="typing-indicator">
              {{ t('chatTurn.typing') }}
            </div>
          </div>

          <section
            v-if="showCoaching"
            class="coaching-strip"
            :aria-label="lt('coaching.title')"
          >
            <div class="coaching-strip__row">
              <strong class="coaching-label"
                >{{ lt('coaching.keywordsLabel') }}:</strong
              >
              <div class="keyword-pills">
                <span
                  v-for="keyword in activeSession.keywords"
                  :key="keyword"
                  class="keyword-pill"
                  :class="{ mastered: studentUsedKeywords.has(keyword) }"
                >
                  <span
                    v-if="studentUsedKeywords.has(keyword)"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                  {{ keyword }}
                </span>
              </div>
            </div>

            <div v-if="latestCoaching?.pinyin" class="coaching-strip__row">
              <strong class="coaching-label"
                >{{ lt('coaching.pinyinLabel') }}:</strong
              >
              <span lang="zh-Latn" class="coaching-pinyin">
                {{ latestCoaching.pinyin }}
              </span>
            </div>

            <div v-if="coachingTipsList.length > 0" class="coaching-strip__row">
              <strong class="coaching-label"
                >{{ lt('coaching.tipsLabel') }}:</strong
              >
              <ul class="coaching-tips">
                <li v-for="tip in coachingTipsList" :key="tip">{{ tip }}</li>
              </ul>
            </div>

            <div
              v-if="suggestedRepliesList.length > 0"
              class="coaching-strip__row"
            >
              <strong class="coaching-label"
                >{{ lt('coaching.repliesLabel') }}:</strong
              >
              <div class="chip-list">
                <button
                  v-for="reply in suggestedRepliesList"
                  :key="reply"
                  type="button"
                  class="phrase-chip phrase-chip--reply"
                  @click="insertChip(reply)"
                >
                  {{ reply }}
                </button>
              </div>
            </div>

            <p v-if="!latestCoaching" class="coaching-fallback">
              {{ lt('coaching.fallbackHint') }}
            </p>
          </section>

          <div class="quick-chips" :aria-label="lt('chips.label')">
            <span class="quick-chips__label">{{ lt('chips.label') }}:</span>
            <div class="chip-list">
              <button
                v-for="chip in quickInsertChips"
                :key="chip"
                type="button"
                class="phrase-chip"
                @click="insertChip(chip)"
              >
                + {{ chip }}
              </button>
            </div>
          </div>

          <form class="composer" @submit.prevent="sendMessage">
            <el-input
              ref="composerInput"
              v-model="input"
              type="textarea"
              :autosize="{ minRows: 1, maxRows: 4 }"
              maxlength="2000"
              :aria-label="t('chatTurn.composerLabel')"
              :placeholder="t('chatTurn.composerPlaceholder')"
              @keydown.enter.exact.prevent="sendMessage"
            />
            <el-button type="primary" native-type="submit" :loading="sending">
              {{ t('chatTurn.sendButton') }}
            </el-button>
          </form>
        </template>
      </section>
    </section>
  </div>
</template>

<style scoped>
.dialogue-studio {
  --ink: var(--color-ink, #102a2f);
  --paper: var(--color-paper, #f5f1e8);
  --surface: var(--color-surface, #fffdf7);
  --jade: var(--color-jade, #2b665a);
  --cinnabar: var(--color-cinnabar, #b64738);
  --cinnabar-text: #8f2d20;
  --muted: #435658;
  --line: var(--color-line-strong, rgba(16, 42, 47, 0.24));
  display: grid;
  min-width: 0;
  min-height: calc(100vh - 76px);
  grid-template-columns: minmax(240px, 300px) minmax(0, 1fr);
  color: var(--ink);
  background: var(--paper);
  font-family: var(--font-body, 'Noto Serif SC', 'Source Han Serif SC', serif);
}

.session-rail {
  min-width: 0;
  min-height: 0;
  border-right: 1px solid var(--line);
  padding: 28px 16px;
  background: #ede5d4;
}

.session-rail > header {
  margin: 0 8px 20px;
  border-bottom: 1px solid rgba(16, 42, 47, 0.18);
  padding-bottom: 16px;
}

.session-rail header p {
  margin: 0 0 5px;
  font-size: 18px;
  font-weight: 700;
}

.session-rail header span,
.generator-copy > span,
.starter-head span {
  color: var(--cinnabar-text);
  font: 700 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.12em;
}

.session-list {
  display: grid;
  gap: 8px;
  max-height: calc(100vh - 200px);
  overflow-y: auto;
}

.session-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: stretch;
  border-left: 3px solid transparent;
  background: transparent;
  transition: 0.2s ease;
}

.session-item:hover,
.session-item.active {
  border-left-color: var(--cinnabar);
  background: rgba(255, 253, 247, 0.78);
}

.session-select {
  display: grid;
  min-width: 0;
  min-height: 44px;
  gap: 4px;
  border: 0;
  padding: 12px;
  color: var(--ink);
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.session-select span,
.session-select small {
  color: var(--muted);
  font: 12px var(--font-mono, ui-monospace, monospace);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-select strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-delete {
  min-width: 44px;
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.session-delete:hover:not(:disabled) {
  color: var(--cinnabar-text);
}

.session-select:focus-visible,
.session-delete:focus-visible,
.speak-button:focus-visible,
.starter-card:focus-visible,
.tool-toggle:focus-visible,
.delete-active-btn:focus-visible,
.phrase-chip:focus-visible {
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 2px;
}

.rail-empty {
  padding: 24px 12px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

.studio-main {
  min-width: 0;
  padding: clamp(18px, 3.5vw, 48px);
}

.generator-panel {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: clamp(20px, 4vw, 56px);
  margin-bottom: 24px;
  border-bottom: 1px solid rgba(16, 42, 47, 0.18);
  padding-bottom: 28px;
}

.generator-copy h1 {
  margin: 8px 0;
  font-family: var(--font-display, Georgia, serif);
  font-size: clamp(26px, 3.8vw, 44px);
  letter-spacing: -0.04em;
  line-height: 1.16;
}

.generator-copy p {
  max-width: 620px;
  margin: 0;
  color: var(--muted);
  line-height: 1.75;
}

.generator-form {
  display: grid;
  min-width: 0;
  align-content: center;
  gap: 12px;
}

.keyword-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.generator-form :deep(.el-button--primary),
.composer :deep(.el-button--primary),
.conversation-tools :deep(.el-button) {
  min-height: 44px;
}

.generator-form :deep(.el-button--primary),
.composer :deep(.el-button--primary) {
  border-color: var(--ink);
  border-radius: 6px;
  background: var(--ink);
}

.starter-section {
  margin-bottom: 26px;
}

.starter-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 12px;
}

.starter-head p {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

.starter-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.starter-card {
  display: grid;
  gap: 6px;
  min-height: 44px;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm, 10px);
  background: var(--surface);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.starter-card:hover:not(:disabled) {
  border-color: var(--jade);
  box-shadow: var(--shadow-sm);
}

.starter-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
}

.starter-level {
  font-weight: 700;
  color: var(--jade);
}

.starter-launch {
  font-weight: 700;
  color: var(--cinnabar-text);
}

.starter-card strong {
  font-size: 15px;
  color: var(--ink);
}

.starter-card p {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.45;
}

.starter-card small {
  font-size: 12px;
  color: var(--jade);
}

.conversation-panel {
  min-width: 0;
  min-height: 500px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm, 10px);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.conversation-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px 20px;
  border-bottom: 1px solid rgba(16, 42, 47, 0.16);
  padding: 16px 20px;
}

.conversation-title {
  min-width: 0;
}

.conversation-header p {
  margin: 0;
  color: var(--cinnabar-text);
  font: 700 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.08em;
}

.conversation-header h2 {
  margin: 4px 0 0;
  font-size: 21px;
  overflow-wrap: anywhere;
}

.conversation-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.provider-badge {
  border: 1px solid currentColor;
  border-radius: 999px;
  padding: 5px 10px;
  color: var(--jade);
  font: 700 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.06em;
}

.provider-badge.external {
  color: var(--cinnabar-text);
}

.tool-toggle,
.delete-active-btn {
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--paper);
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.tool-toggle[aria-pressed='true'] {
  border-color: var(--jade);
  background: var(--color-success-soft, #e4f0ea);
  color: var(--jade);
}

.delete-active-btn {
  color: var(--cinnabar-text);
  background: var(--surface);
}

.delete-active-btn:hover:not(:disabled) {
  background: var(--color-danger-soft, #f8e9e5);
  border-color: var(--cinnabar);
}

.dialogue-body {
  height: min(48vh, 480px);
  overflow-y: auto;
  padding: clamp(16px, 3.5vw, 34px);
}

.turn {
  display: grid;
  max-width: 82%;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 12px;
  margin-bottom: 22px;
}

.turn.student {
  margin-left: auto;
  grid-template-columns: minmax(0, 1fr) 44px;
}

.turn.student .speaker-index {
  grid-column: 2;
  grid-row: 1;
  background: var(--cinnabar-text);
}

.turn.student .turn-body {
  grid-column: 1;
  grid-row: 1;
  text-align: right;
}

.turn.system {
  max-width: 100%;
  padding-block: 8px;
  color: var(--muted);
  font-size: 14px;
}

.speaker-index {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 8px;
  color: #fffdf7;
  background: var(--jade);
  font-size: 12px;
  font-weight: 700;
}

.turn-body {
  min-width: 0;
}

.turn p {
  margin: 0;
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.turn-pinyin {
  margin-top: 4px !important;
  font-size: 13px;
  color: var(--jade);
}

.speak-button {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  align-items: center;
  border: 0;
  padding: 6px 10px 6px 0;
  color: var(--jade);
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
}

.speak-button:disabled {
  color: var(--muted);
  opacity: 0.6;
  cursor: not-allowed;
}

.typing-indicator {
  color: var(--muted);
  font-size: 13px;
  animation: pulse 1.2s ease-in-out infinite;
}

.coaching-strip {
  display: grid;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid rgba(16, 42, 47, 0.14);
  background: #f8f4ea;
  font-size: 13px;
}

.coaching-strip__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.coaching-label {
  color: var(--ink);
  font-size: 12px;
}

.coaching-pinyin {
  color: var(--jade);
  font-weight: 700;
}

.coaching-tips {
  margin: 0;
  padding-left: 18px;
  color: var(--ink);
}

.coaching-fallback {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}

.keyword-pills,
.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.keyword-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--muted);
  font-size: 12px;
  font-weight: 700;
}

.keyword-pill.mastered {
  border-color: var(--jade);
  background: var(--color-success-soft, #e4f0ea);
  color: var(--jade);
}

.quick-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-top: 1px solid rgba(16, 42, 47, 0.12);
  background: var(--surface);
}

.quick-chips__label {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}

.phrase-chip {
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  color: var(--ink);
  font-size: 13px;
  cursor: pointer;
}

.phrase-chip:hover {
  border-color: var(--jade);
  color: var(--jade);
}

.phrase-chip--reply {
  border-color: var(--jade);
  background: var(--color-success-soft, #e4f0ea);
  color: var(--jade);
  font-weight: 700;
}

.composer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  border-top: 1px solid rgba(16, 42, 47, 0.16);
  padding: 14px 16px;
}

.conversation-state {
  padding: 72px 24px;
}

@keyframes pulse {
  50% {
    opacity: 0.45;
  }
}

@media (max-width: 1100px) {
  .starter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .dialogue-studio {
    grid-template-columns: 1fr;
  }

  .session-rail {
    border-right: 0;
    border-bottom: 1px solid var(--line);
    padding: 18px 14px;
  }

  .session-list {
    display: flex;
    max-height: none;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .session-item {
    flex: 0 0 230px;
  }

  .generator-panel {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .studio-main {
    padding: 16px 12px;
  }

  .keyword-row,
  .starter-grid {
    grid-template-columns: 1fr;
  }

  .conversation-header,
  .conversation-tools {
    align-items: flex-start;
    flex-direction: column;
  }

  .turn {
    max-width: 96%;
  }

  .composer {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .session-item {
    transition: none;
  }

  .typing-indicator {
    animation: none;
  }
}
</style>
