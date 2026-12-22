<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch
} from 'vue'
import { useI18n } from 'vue-i18n'

import {
  getDigitalHumanScenarios,
  LOCAL_COURSE_RECS,
  LOCAL_PERSONAS,
  LOCAL_SCENARIOS,
  LOCAL_TEACHER_RECS,
  sendDigitalHumanTurn
} from '@/api/digitalHuman'
import { useDigitalHumanSpeech } from '@/composables/useDigitalHumanSpeech'
import DigitalHumanAvatar from './DigitalHumanAvatar.vue'

const props = defineProps({
  initialScenarioId: {
    type: String,
    default: 'daily-cafe'
  },
  compact: {
    type: Boolean,
    default: false
  },
  initialTeacherId: {
    type: String,
    default: ''
  },
  initialCourseId: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['selectTeacher', 'selectCourse'])

const { locale } = useI18n()
const { t: lt } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      eyebrow: '数字人中文沉浸演练室',
      title: '与小雅老师实时对话练习',
      subtitle:
        '无需外部付费密钥即可离线/本地体验多轮情景口语、拼音声调精讲与课程师资智能推荐。',
      scenariosLabel: '选择对话场景',
      providerLocal: '本地引擎就绪',
      providerExternal: 'AI 增强模式',
      status: {
        ready: '准备就绪',
        listening: '正在聆听',
        thinking: '思考反馈中',
        speaking: '正在讲解',
        encouraging: '为你点赞'
      },
      controls: {
        play: '播放回复',
        replay: '重听',
        stop: '停止',
        speed: '语速',
        mute: '静音',
        unmute: '取消静音',
        pinyinOn: '拼音：开',
        pinyinOff: '拼音：关',
        glossOn: '英文释义：开',
        glossOff: '英文释义：关',
        toneGuide: '声调参考',
        listenTurn: '朗读此句'
      },
      tones: {
        heading: '普通话四声与轻声轮廓',
        t1Name: '一声 高平',
        t1Sample: 'mā 妈',
        t2Name: '二声 上扬',
        t2Sample: 'má 麻',
        t3Name: '三声 曲折',
        t3Sample: 'mǎ 马',
        t4Name: '四声 全降',
        t4Sample: 'mà 骂',
        t5Name: '轻声 短轻',
        t5Sample: 'ma 吗'
      },
      speakers: {
        tutor: '小雅老师',
        student: '我'
      },
      inspector: {
        heading: '即时教学解析',
        tabs: {
          grammar: '语法点拨',
          pronunciation: '发音与变调',
          culture: '文化语境',
          vocabulary: '核心词汇'
        },
        toneMarkers: '声调标记',
        tapVocabHint: '点击词汇可朗读并填入输入框'
      },
      suggestions: {
        heading: '推荐一说（点击即发并朗读）',
        useAndSpeak: '使用并朗读',
        insertOnly: '填入编辑'
      },
      composer: {
        label: '输入你的中文回复',
        placeholder: '输入中文句子（例如：你好，请问这里有热乌龙茶吗？）…',
        send: '发送',
        sending: '生成中…',
        micStart: '语音输入',
        micStop: '停止录音',
        micUnsupported:
          '当前浏览器暂不支持语音识别，可直接使用文字输入或下方快捷表达。',
        micDenied: '未获得麦克风权限，请使用下方文字输入或快捷表达。',
        micUnrecognized: '未能识别到清晰语音，请靠近麦克风重试或直接输入文字。'
      },
      recommendations: {
        heading: '为你匹配的认证教师与课程',
        teachersTitle: '认证中文教师',
        coursesTitle: '推荐精品课程',
        viewTeacher: '查看教师档案',
        viewCourse: '查看课程详情',
        ratingLabel: '评分'
      }
    },
    en: {
      eyebrow: 'INTERACTIVE DIGITAL HUMAN STUDIO',
      title: 'Practise Mandarin live with Teacher Xiaoya',
      subtitle:
        'Multi-turn situational speaking, tone sandhi coaching, and smart tutor/course matching — runs smoothly locally without external API keys.',
      scenariosLabel: 'Choose practice scenario',
      providerLocal: 'LOCAL READY',
      providerExternal: 'AI ENHANCED',
      status: {
        ready: 'Ready',
        listening: 'Listening',
        thinking: 'Thinking',
        speaking: 'Speaking',
        encouraging: 'Encouraging'
      },
      controls: {
        play: 'Play reply',
        replay: 'Replay',
        stop: 'Stop',
        speed: 'Speed',
        mute: 'Mute',
        unmute: 'Unmute',
        pinyinOn: 'Pinyin: On',
        pinyinOff: 'Pinyin: Off',
        glossOn: 'English: On',
        glossOff: 'English: Off',
        toneGuide: 'Tone guide',
        listenTurn: 'Listen'
      },
      tones: {
        heading: 'Mandarin Tone Contour Reference',
        t1Name: '1st · High',
        t1Sample: 'mā mother',
        t2Name: '2nd · Rising',
        t2Sample: 'má hemp',
        t3Name: '3rd · Dipping',
        t3Sample: 'mǎ horse',
        t4Name: '4th · Falling',
        t4Sample: 'mà scold',
        t5Name: 'Neutral',
        t5Sample: 'ma particle'
      },
      speakers: {
        tutor: 'Teacher Xiaoya',
        student: 'You'
      },
      inspector: {
        heading: 'Live Coaching Inspector',
        tabs: {
          grammar: 'Grammar',
          pronunciation: 'Tone & Sandhi',
          culture: 'Culture',
          vocabulary: 'Vocabulary'
        },
        toneMarkers: 'Tone contours',
        tapVocabHint: 'Tap a vocabulary pill to hear and insert it'
      },
      suggestions: {
        heading: 'One-click replies',
        useAndSpeak: 'Use & Speak',
        insertOnly: 'Insert'
      },
      composer: {
        label: 'Your Chinese reply',
        placeholder:
          'Type a Chinese sentence (e.g., 你好，请问这里有热乌龙茶吗？)…',
        send: 'Send',
        sending: 'Thinking…',
        micStart: 'Voice input',
        micStop: 'Stop listening',
        micUnsupported:
          'Speech recognition is unavailable in this browser — type below or tap a one-click reply.',
        micDenied:
          'Microphone access was denied. Continue with typed replies or quick chips below.',
        micUnrecognized:
          'No clear speech detected. Please try again or type your reply below.'
      },
      recommendations: {
        heading: 'Recommended Certified Teachers & Courses',
        teachersTitle: 'Certified Chinese Tutors',
        coursesTitle: 'Matched Courses',
        viewTeacher: 'View teacher profile',
        viewCourse: 'View course details',
        ratingLabel: 'Rating'
      }
    }
  }
})

const {
  isSpeaking,
  isListening,
  currentViseme,
  rate,
  muted,
  sttSupported,
  speak,
  stop,
  setRate,
  toggleMute,
  startListening,
  stopListening,
  playChime
} = useDigitalHumanSpeech({ initialRate: 0.88 })

const scenarios = ref(LOCAL_SCENARIOS)
const personas = ref(LOCAL_PERSONAS)
const activeScenarioId = ref(
  LOCAL_SCENARIOS.some((s) => s.id === props.initialScenarioId)
    ? props.initialScenarioId
    : LOCAL_SCENARIOS[0].id
)
const activeTab = ref('grammar')
const showPinyin = ref(true)
const showEnglish = ref(true)
const showToneGuide = ref(false)
const sending = ref(false)
const providerMode = ref('local')
const encouragementActive = ref(false)
const composerText = ref('')
const micNotice = ref('')
const feedRef = ref(null)
const composerRef = ref(null)

const instanceId = useId()
let sessionEpoch = 0
let unmounted = false

const turns = ref([])
const currentCoaching = ref(null)
const recommendations = ref({
  teachers: LOCAL_TEACHER_RECS['daily-cafe'],
  courses: LOCAL_COURSE_RECS['daily-cafe']
})

const activeScenario = computed(
  () =>
    scenarios.value.find((item) => item.id === activeScenarioId.value) ||
    scenarios.value[0]
)

const activePersona = computed(
  () =>
    personas.value.find(
      (item) => item.id === activeScenario.value?.personaId
    ) ||
    personas.value[0] ||
    LOCAL_PERSONAS[0]
)

const avatarState = computed(() => {
  if (isSpeaking.value) return 'speaking'
  if (isListening.value) return 'listening'
  if (sending.value) return 'thinking'
  if (encouragementActive.value) return 'encouraging'
  return 'ready'
})

const statusLabel = computed(() => lt(`status.${avatarState.value}`))

const lastTutorTurn = computed(
  () =>
    turns.value
      .slice()
      .reverse()
      .find((t) => t.speaker === 'tutor') || null
)

const inspectorTabs = computed(() => [
  { id: 'grammar', label: lt('inspector.tabs.grammar') },
  { id: 'pronunciation', label: lt('inspector.tabs.pronunciation') },
  { id: 'culture', label: lt('inspector.tabs.culture') },
  { id: 'vocabulary', label: lt('inspector.tabs.vocabulary') }
])

const toneItems = computed(() => [
  {
    id: '1',
    mark: 'ˉ',
    pitch: '55',
    name: lt('tones.t1Name'),
    sample: lt('tones.t1Sample')
  },
  {
    id: '2',
    mark: 'ˊ',
    pitch: '35',
    name: lt('tones.t2Name'),
    sample: lt('tones.t2Sample')
  },
  {
    id: '3',
    mark: 'ˇ',
    pitch: '214',
    name: lt('tones.t3Name'),
    sample: lt('tones.t3Sample')
  },
  {
    id: '4',
    mark: 'ˋ',
    pitch: '51',
    name: lt('tones.t4Name'),
    sample: lt('tones.t4Sample')
  },
  {
    id: '5',
    mark: '·',
    pitch: '·',
    name: lt('tones.t5Name'),
    sample: lt('tones.t5Sample')
  }
])

function localizedText(value) {
  if (!value) return ''
  if (typeof value === 'string') return value
  return locale.value === 'zh'
    ? value.zh || value.en || ''
    : value.en || value.zh || ''
}

function prioritizeRecommendations(recs) {
  const teachers = Array.isArray(recs?.teachers) ? [...recs.teachers] : []
  const courses = Array.isArray(recs?.courses) ? [...recs.courses] : []
  if (props.initialTeacherId) {
    teachers.sort((a, b) =>
      a.id === props.initialTeacherId
        ? -1
        : b.id === props.initialTeacherId
          ? 1
          : 0
    )
  }
  if (props.initialCourseId) {
    courses.sort((a, b) =>
      a.id === props.initialCourseId
        ? -1
        : b.id === props.initialCourseId
          ? 1
          : 0
    )
  }
  return { teachers, courses }
}

function initScenarioSession(scenario) {
  if (!scenario) return
  sessionEpoch += 1
  sending.value = false
  stop()
  encouragementActive.value = false
  const starter = scenario.starterPrompt || {}
  turns.value = [
    {
      id: `turn-init-${scenario.id}`,
      speaker: 'tutor',
      hanzi: starter.hanzi || '',
      pinyin: starter.pinyin || '',
      english: starter.english || '',
      toneMarkers: starter.toneMarkers || []
    }
  ]
  currentCoaching.value = {
    pinyin: starter.pinyin || '',
    grammarNote: scenario.grammarNote || null,
    pronunciationTip: scenario.pronunciationTip || null,
    culturalNote: scenario.culturalNote || null,
    vocabulary: scenario.vocabulary || [],
    suggestedReplies: scenario.suggestedReplies || [],
    toneMarkers: starter.toneMarkers || []
  }
  recommendations.value = prioritizeRecommendations({
    teachers:
      LOCAL_TEACHER_RECS[scenario.id] || LOCAL_TEACHER_RECS['daily-cafe'],
    courses: LOCAL_COURSE_RECS[scenario.id] || LOCAL_COURSE_RECS['daily-cafe']
  })
}

function selectScenario(scenarioId) {
  const found = scenarios.value.find((s) => s.id === scenarioId)
  if (!found) return
  activeScenarioId.value = found.id
  initScenarioSession(found)
}

async function scrollFeed() {
  await nextTick()
  feedRef.value?.scrollTo?.({
    top: feedRef.value.scrollHeight,
    behavior: 'smooth'
  })
}

async function submitMessage(rawText, options = {}) {
  const content = String(rawText ?? composerText.value).trim()
  if (!content || sending.value || unmounted) return

  sending.value = true
  const requestEpoch = sessionEpoch

  if (!options.keepComposer) {
    composerText.value = ''
  }
  micNotice.value = ''
  encouragementActive.value = false

  const studentTurn = {
    id: `turn-student-${Date.now()}-${turns.value.length}`,
    speaker: 'student',
    hanzi: content
  }
  turns.value.push(studentTurn)
  await scrollFeed()
  if (unmounted || requestEpoch !== sessionEpoch) return

  playChime('send')

  try {
    const historyPayload = turns.value.slice(-8).map((item) => ({
      speaker: item.speaker,
      content: item.hanzi
    }))

    const result = await sendDigitalHumanTurn({
      scenarioId: activeScenarioId.value,
      message: content,
      locale: locale.value === 'zh' ? 'zh' : 'en',
      history: historyPayload,
      learnerLevel: activeScenario.value?.level || 'HSK 2'
    })

    if (unmounted || requestEpoch !== sessionEpoch) return

    providerMode.value = result?.provider === 'external' ? 'external' : 'local'

    const reply = result?.reply || {}
    const tutorTurn = {
      id: `turn-tutor-${Date.now()}-${turns.value.length}`,
      speaker: 'tutor',
      hanzi: reply.hanzi || '',
      pinyin: reply.pinyin || result?.coaching?.pinyin || '',
      english: reply.english || '',
      toneMarkers: reply.toneMarkers || []
    }
    turns.value.push(tutorTurn)

    if (result?.coaching) {
      currentCoaching.value = {
        ...result.coaching,
        toneMarkers:
          reply.toneMarkers || currentCoaching.value?.toneMarkers || []
      }
    }

    if (result?.recommendations) {
      recommendations.value = prioritizeRecommendations(result.recommendations)
    }

    encouragementActive.value = result?.avatarState?.mood === 'encouraging'

    await scrollFeed()
    if (unmounted || requestEpoch !== sessionEpoch) return

    playChime('receive')

    if (!muted.value && tutorTurn.hanzi) {
      speak(tutorTurn.hanzi, {
        rate: Number(rate.value) || result?.avatarState?.speakingRate || 0.88,
        visemeSequence: result?.avatarState?.visemeSequence
      })
    }
  } finally {
    if (!unmounted && requestEpoch === sessionEpoch) {
      sending.value = false
    }
  }
}

function handleUseAndSpeak(suggestion) {
  const text =
    typeof suggestion === 'string' ? suggestion : suggestion?.hanzi || ''
  if (!text) return
  submitMessage(text, { keepComposer: true })
}

function handleInsertChip(text) {
  const val = typeof text === 'string' ? text : text?.hanzi || ''
  if (!val) return
  composerText.value = composerText.value
    ? `${composerText.value} ${val}`.trim()
    : val
  nextTick(() => {
    composerRef.value?.focus?.()
  })
}

function handleVocabClick(vocab) {
  if (!vocab?.hanzi) return
  handleInsertChip(vocab.hanzi)
  if (!muted.value) {
    speak(vocab.hanzi)
  }
}

function handleReplayLast() {
  if (!lastTutorTurn.value?.hanzi) return
  speak(lastTutorTurn.value.hanzi)
}

function handleMicToggle() {
  micNotice.value = ''
  if (isListening.value) {
    stopListening()
    return
  }
  startListening({
    onResult: (spoken) => {
      composerText.value = composerText.value
        ? `${composerText.value} ${spoken}`.trim()
        : spoken
    },
    onError: (code) => {
      if (code === 'denied') {
        micNotice.value = lt('composer.micDenied')
      } else if (code === 'unsupported') {
        micNotice.value = lt('composer.micUnsupported')
      } else {
        micNotice.value = lt('composer.micUnrecognized')
      }
    }
  })
}

function handleSelectTeacher(teacher) {
  emit('selectTeacher', teacher)
}

function handleSelectCourse(course) {
  emit('selectCourse', course)
}

watch(
  () => props.initialScenarioId,
  (nextId) => {
    if (nextId && scenarios.value.some((s) => s.id === nextId)) {
      activeScenarioId.value = nextId
      initScenarioSession(
        scenarios.value.find((s) => s.id === nextId) || scenarios.value[0]
      )
    }
  }
)

initScenarioSession(activeScenario.value)

onMounted(async () => {
  const mountEpoch = sessionEpoch
  const data = await getDigitalHumanScenarios()
  if (unmounted) return
  if (Array.isArray(data?.scenarios) && data.scenarios.length > 0) {
    scenarios.value = data.scenarios
  }
  if (Array.isArray(data?.personas) && data.personas.length > 0) {
    personas.value = data.personas
  }
  const target =
    scenarios.value.find((s) => s.id === props.initialScenarioId) ||
    scenarios.value.find((s) => s.id === activeScenarioId.value) ||
    scenarios.value[0]
  if (target && mountEpoch === sessionEpoch && turns.value.length <= 1) {
    activeScenarioId.value = target.id
    initScenarioSession(target)
  }
})

onBeforeUnmount(() => {
  unmounted = true
  sessionEpoch += 1
  stop()
  stopListening()
})
</script>

<template>
  <section
    class="dh-studio"
    :class="{ 'dh-studio--compact': compact }"
    :aria-label="lt('title')"
  >
    <header v-if="!compact" class="dh-studio__header">
      <div class="dh-studio__intro">
        <p class="dh-studio__eyebrow">{{ lt('eyebrow') }}</p>
        <h1 class="dh-studio__title">{{ lt('title') }}</h1>
        <p class="dh-studio__subtitle">{{ lt('subtitle') }}</p>
      </div>
      <div class="dh-studio__meta">
        <span class="dh-studio__provider-pill">
          {{
            providerMode === 'external'
              ? lt('providerExternal')
              : lt('providerLocal')
          }}
        </span>
      </div>
    </header>

    <!-- Scenario Switcher -->
    <nav class="dh-scenarios" :aria-label="lt('scenariosLabel')">
      <button
        v-for="item in scenarios"
        :key="item.id"
        type="button"
        class="dh-scenario-pill"
        :class="{ 'is-active': item.id === activeScenarioId }"
        :aria-pressed="item.id === activeScenarioId"
        @click="selectScenario(item.id)"
      >
        <span class="dh-scenario-pill__mark" aria-hidden="true">{{
          item.mark
        }}</span>
        <span class="dh-scenario-pill__copy">
          <strong>{{ locale === 'zh' ? item.titleZh : item.titleEn }}</strong>
          <small
            >{{ item.level }} ·
            {{ locale === 'zh' ? item.badgeZh : item.badgeEn }}</small
          >
        </span>
      </button>
    </nav>

    <div class="dh-studio__grid">
      <!-- Left: Expressive Avatar Stage + Voice Controls -->
      <aside class="dh-stage-panel">
        <div class="dh-stage-panel__top">
          <span class="dh-stage-goal">
            {{
              locale === 'zh' ? activeScenario?.goalZh : activeScenario?.goalEn
            }}
          </span>
        </div>

        <div class="dh-stage-panel__avatar">
          <DigitalHumanAvatar
            :state="avatarState"
            :viseme="currentViseme"
            :persona="activePersona"
            :size="compact ? 'sm' : 'md'"
            :speaking="isSpeaking"
          />
        </div>

        <div class="dh-stage-panel__status" role="status" aria-live="polite">
          <span class="dh-status-chip" :class="`is-${avatarState}`">
            {{ statusLabel }}
          </span>
        </div>

        <div class="dh-toolbar">
          <button
            v-if="isSpeaking"
            type="button"
            class="dh-btn dh-btn--danger"
            @click="stop"
          >
            {{ lt('controls.stop') }}
          </button>
          <button
            v-else
            type="button"
            class="dh-btn dh-btn--primary"
            :disabled="!lastTutorTurn || muted"
            @click="handleReplayLast"
          >
            {{ turns.length > 1 ? lt('controls.replay') : lt('controls.play') }}
          </button>

          <label class="dh-rate-select">
            <span>{{ lt('controls.speed') }}</span>
            <select
              :value="rate"
              :aria-label="lt('controls.speed')"
              @change="setRate($event.target.value)"
            >
              <option :value="0.75">0.75×</option>
              <option :value="0.88">0.88×</option>
              <option :value="1.05">1.05×</option>
            </select>
          </label>

          <button
            type="button"
            class="dh-btn"
            :aria-pressed="muted"
            @click="toggleMute"
          >
            {{ muted ? lt('controls.unmute') : lt('controls.mute') }}
          </button>

          <button
            type="button"
            class="dh-btn"
            :class="{ 'is-on': showPinyin }"
            :aria-pressed="showPinyin"
            @click="showPinyin = !showPinyin"
          >
            {{
              showPinyin ? lt('controls.pinyinOn') : lt('controls.pinyinOff')
            }}
          </button>

          <button
            type="button"
            class="dh-btn"
            :class="{ 'is-on': showEnglish }"
            :aria-pressed="showEnglish"
            @click="showEnglish = !showEnglish"
          >
            {{ showEnglish ? lt('controls.glossOn') : lt('controls.glossOff') }}
          </button>

          <button
            type="button"
            class="dh-btn"
            :class="{ 'is-on': showToneGuide }"
            :aria-pressed="showToneGuide"
            @click="showToneGuide = !showToneGuide"
          >
            {{ lt('controls.toneGuide') }}
          </button>
        </div>

        <section
          v-if="showToneGuide"
          class="dh-tone-guide"
          :aria-label="lt('tones.heading')"
        >
          <strong class="dh-tone-guide__title">{{
            lt('tones.heading')
          }}</strong>
          <div class="dh-tone-guide__grid">
            <div v-for="item in toneItems" :key="item.id" class="dh-tone-card">
              <span class="dh-tone-card__mark">{{ item.mark }}</span>
              <span class="dh-tone-card__pitch tabular-nums">{{
                item.pitch
              }}</span>
              <small>{{ item.name }}</small>
              <em lang="zh-Latn">{{ item.sample }}</em>
            </div>
          </div>
        </section>
      </aside>

      <!-- Center: Dialogue Feed, Coaching Inspector, Composer -->
      <div class="dh-dialogue-panel">
        <div ref="feedRef" class="dh-feed" aria-live="polite">
          <article
            v-for="turn in turns"
            :key="turn.id"
            class="dh-turn"
            :class="`dh-turn--${turn.speaker}`"
          >
            <div class="dh-turn__head">
              <span class="dh-turn__speaker">
                {{
                  turn.speaker === 'tutor'
                    ? lt('speakers.tutor')
                    : lt('speakers.student')
                }}
              </span>
              <button
                v-if="turn.speaker === 'tutor'"
                type="button"
                class="dh-turn__listen"
                :disabled="muted"
                @click="speak(turn.hanzi)"
              >
                ▶ {{ lt('controls.listenTurn') }}
              </button>
            </div>
            <p class="dh-turn__hanzi" lang="zh-CN">{{ turn.hanzi }}</p>
            <p
              v-if="showPinyin && turn.pinyin"
              class="dh-turn__pinyin"
              lang="zh-Latn"
            >
              {{ turn.pinyin }}
            </p>
            <p v-if="showEnglish && turn.english" class="dh-turn__english">
              {{ turn.english }}
            </p>
          </article>

          <div v-if="sending" class="dh-thinking" role="status">
            <span class="dh-thinking__dot" aria-hidden="true"></span>
            {{ lt('composer.sending') }}
          </div>
        </div>

        <!-- Coaching Inspector -->
        <section
          v-if="currentCoaching"
          class="dh-inspector"
          :aria-label="lt('inspector.heading')"
        >
          <div class="dh-inspector__header">
            <strong>{{ lt('inspector.heading') }}</strong>
            <div class="dh-inspector__tabs" role="tablist">
              <button
                v-for="tab in inspectorTabs"
                :id="`${instanceId}-tab-${tab.id}`"
                :key="tab.id"
                type="button"
                role="tab"
                class="dh-tab-btn"
                :class="{ 'is-active': activeTab === tab.id }"
                :aria-selected="activeTab === tab.id"
                :aria-controls="`${instanceId}-panel-${tab.id}`"
                @click="activeTab = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <div
            :id="`${instanceId}-panel-${activeTab}`"
            class="dh-inspector__body"
            role="tabpanel"
            :aria-labelledby="`${instanceId}-tab-${activeTab}`"
          >
            <template v-if="activeTab === 'grammar'">
              <p class="dh-inspector__text">
                {{ localizedText(currentCoaching.grammarNote) }}
              </p>
            </template>

            <template v-else-if="activeTab === 'pronunciation'">
              <p class="dh-inspector__text">
                {{ localizedText(currentCoaching.pronunciationTip) }}
              </p>
              <div
                v-if="currentCoaching.toneMarkers?.length"
                class="dh-tone-markers"
              >
                <span class="dh-tone-markers__label"
                  >{{ lt('inspector.toneMarkers') }}:</span
                >
                <span
                  v-for="marker in currentCoaching.toneMarkers"
                  :key="marker"
                  class="dh-tone-marker-pill"
                  lang="zh-Latn"
                >
                  {{ marker }}
                </span>
              </div>
            </template>

            <template v-else-if="activeTab === 'culture'">
              <p class="dh-inspector__text">
                {{ localizedText(currentCoaching.culturalNote) }}
              </p>
            </template>

            <template v-else-if="activeTab === 'vocabulary'">
              <p class="dh-vocab-hint">{{ lt('inspector.tapVocabHint') }}</p>
              <div class="dh-vocab-list">
                <button
                  v-for="vocab in currentCoaching.vocabulary"
                  :key="vocab.hanzi"
                  type="button"
                  class="dh-vocab-pill"
                  @click="handleVocabClick(vocab)"
                >
                  <strong lang="zh-CN">{{ vocab.hanzi }}</strong>
                  <span v-if="showPinyin" lang="zh-Latn">{{
                    vocab.pinyin
                  }}</span>
                  <small v-if="showEnglish">{{ vocab.meaning }}</small>
                </button>
              </div>
            </template>
          </div>
        </section>

        <!-- One-Click Suggested Replies -->
        <section
          v-if="currentCoaching?.suggestedReplies?.length"
          class="dh-suggestions"
          :aria-label="lt('suggestions.heading')"
        >
          <span class="dh-suggestions__label">{{
            lt('suggestions.heading')
          }}</span>
          <div class="dh-suggestions__list">
            <div
              v-for="(item, idx) in currentCoaching.suggestedReplies"
              :key="item.hanzi || idx"
              class="dh-suggestion-card"
            >
              <div class="dh-suggestion-card__text">
                <strong lang="zh-CN">{{ item.hanzi || item }}</strong>
                <span
                  v-if="showPinyin && item.pinyin"
                  class="dh-suggestion-card__pinyin"
                  lang="zh-Latn"
                >
                  {{ item.pinyin }}
                </span>
                <small v-if="showEnglish && item.english">{{
                  item.english
                }}</small>
              </div>
              <div class="dh-suggestion-card__actions">
                <button
                  type="button"
                  class="dh-chip-btn dh-chip-btn--primary"
                  :disabled="sending"
                  @click="handleUseAndSpeak(item)"
                >
                  {{ lt('suggestions.useAndSpeak') }}
                </button>
                <button
                  type="button"
                  class="dh-chip-btn"
                  @click="handleInsertChip(item)"
                >
                  {{ lt('suggestions.insertOnly') }}
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- Mic Notice / Graceful Fallback -->
        <p
          v-if="!sttSupported || micNotice"
          class="dh-mic-notice"
          role="status"
        >
          {{ micNotice || lt('composer.micUnsupported') }}
        </p>

        <!-- Text + Voice Composer -->
        <form class="dh-composer" @submit.prevent="submitMessage()">
          <button
            type="button"
            class="dh-mic-btn"
            :class="{ 'is-listening': isListening }"
            :disabled="!sttSupported"
            :aria-label="
              isListening ? lt('composer.micStop') : lt('composer.micStart')
            "
            :title="
              sttSupported
                ? isListening
                  ? lt('composer.micStop')
                  : lt('composer.micStart')
                : lt('composer.micUnsupported')
            "
            @click="handleMicToggle"
          >
            {{ isListening ? '■' : '🎙' }}
          </button>

          <textarea
            ref="composerRef"
            v-model="composerText"
            rows="2"
            maxlength="500"
            class="dh-composer__input"
            :aria-label="lt('composer.label')"
            :placeholder="lt('composer.placeholder')"
            @keydown.enter.exact.prevent="submitMessage()"
          ></textarea>

          <button
            type="submit"
            class="dh-composer__send"
            :disabled="sending || !composerText.trim()"
          >
            {{ sending ? lt('composer.sending') : lt('composer.send') }}
          </button>
        </form>
      </div>

      <!-- Right: Recommended Certified Teachers & Courses -->
      <aside class="dh-recs-panel" :aria-label="lt('recommendations.heading')">
        <h2 class="dh-recs-panel__heading">
          {{ lt('recommendations.heading') }}
        </h2>

        <div class="dh-recs-group">
          <h3 class="dh-recs-group__title">
            {{ lt('recommendations.teachersTitle') }}
          </h3>
          <a
            v-for="teacher in recommendations.teachers"
            :key="teacher.id"
            :href="`/teachers/${teacher.id}`"
            class="dh-rec-card"
            @click.prevent="handleSelectTeacher(teacher)"
          >
            <div class="dh-rec-card__head">
              <strong>{{ teacher.displayName }}</strong>
              <span
                v-if="teacher.rating"
                class="dh-rec-card__rating tabular-nums"
              >
                ★ {{ Number(teacher.rating).toFixed(2) }}
              </span>
            </div>
            <p class="dh-rec-card__sub">{{ teacher.title }}</p>
            <span class="dh-rec-card__cta"
              >{{ lt('recommendations.viewTeacher') }} →</span
            >
          </a>
        </div>

        <div class="dh-recs-group">
          <h3 class="dh-recs-group__title">
            {{ lt('recommendations.coursesTitle') }}
          </h3>
          <a
            v-for="course in recommendations.courses"
            :key="course.id"
            :href="`/courses/${course.id}`"
            class="dh-rec-card"
            @click.prevent="handleSelectCourse(course)"
          >
            <div class="dh-rec-card__head">
              <strong>{{ course.title }}</strong>
            </div>
            <p class="dh-rec-card__sub">
              {{ course.hskLevel || course.level }} · {{ course.category }}
            </p>
            <span class="dh-rec-card__cta"
              >{{ lt('recommendations.viewCourse') }} →</span
            >
          </a>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.dh-studio {
  width: min(100% - 2rem, var(--content-max, 1280px));
  margin: 0 auto;
  padding: clamp(1.5rem, 3.5vw, 3rem) 0;
  color: var(--color-ink);
  font-family: var(--font-body);
  min-width: 0;
}

.dh-studio--compact {
  width: 100%;
  padding: 0.75rem 0;
}

.dh-studio__header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem 1.5rem;
  padding-bottom: 1.25rem;
  border-bottom: 2px solid var(--color-ink);
}

.dh-studio__eyebrow {
  margin: 0 0 0.35rem;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--color-cinnabar);
}

.dh-studio__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.8rem, 4vw, 3rem);
  line-height: 1.15;
  letter-spacing: -0.02em;
}

.dh-studio__subtitle {
  margin: 0.55rem 0 0;
  max-width: 62ch;
  color: var(--color-ink-muted);
}

.dh-studio__provider-pill {
  display: inline-flex;
  align-items: center;
  min-height: 2.25rem;
  padding: 0.35rem 0.85rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
}

.dh-scenarios {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11.5rem, 1fr));
  gap: 0.6rem;
  margin-top: 1.25rem;
}

.dh-scenario-pill {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 3.5rem;
  padding: 0.6rem 0.85rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.dh-scenario-pill:hover {
  border-color: var(--color-jade);
  background: var(--color-paper-tint);
}

.dh-scenario-pill.is-active {
  border-color: var(--color-jade);
  background: var(--color-jade-soft);
  box-shadow: inset 3px 0 0 var(--color-jade);
}

.dh-scenario-pill__mark {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  flex: none;
  border-radius: var(--radius-sm);
  background: var(--color-paper-warm);
  color: var(--color-cinnabar);
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 700;
}

.dh-scenario-pill__copy {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
}

.dh-scenario-pill__copy strong {
  font-size: 0.88rem;
  color: var(--color-ink);
  overflow-wrap: anywhere;
}

.dh-scenario-pill__copy small {
  font-size: 0.74rem;
  color: var(--color-ink-muted);
}

.dh-studio__grid {
  display: grid;
  grid-template-columns: minmax(17rem, 0.82fr) minmax(0, 1.45fr) minmax(
      16rem,
      0.85fr
    );
  gap: 1.25rem;
  margin-top: 1.25rem;
  align-items: start;
}

.dh-studio--compact .dh-studio__grid {
  grid-template-columns: minmax(14rem, 0.75fr) minmax(0, 1.4fr);
}

.dh-studio--compact .dh-recs-panel {
  grid-column: 1 / -1;
}

.dh-stage-panel,
.dh-dialogue-panel,
.dh-recs-panel {
  min-width: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  padding: 1.15rem;
}

.dh-stage-panel {
  display: grid;
  gap: 1rem;
  justify-items: center;
  background: linear-gradient(
    180deg,
    var(--color-surface) 0%,
    var(--color-paper-tint) 100%
  );
}

.dh-stage-goal {
  display: block;
  font-size: 0.85rem;
  color: var(--color-ink-muted);
  text-align: center;
}

.dh-status-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.75rem;
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-size: 0.78rem;
  font-weight: 700;
}

.dh-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
}

.dh-btn,
.dh-chip-btn,
.dh-tab-btn,
.dh-vocab-pill,
.dh-mic-btn,
.dh-composer__send {
  min-height: 44px;
  min-width: 44px;
  border-radius: var(--radius-sm);
  font-weight: 600;
  cursor: pointer;
}

.dh-btn {
  padding: 0.45rem 0.85rem;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: 0.82rem;
}

.dh-btn:hover:not(:disabled) {
  border-color: var(--color-jade);
  background: var(--color-paper-tint);
}

.dh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dh-btn.is-on {
  border-color: var(--color-jade);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
}

.dh-btn--primary {
  border-color: var(--color-jade);
  background: var(--color-jade);
  color: var(--color-surface);
}

.dh-btn--primary:hover:not(:disabled) {
  background: var(--color-jade-hover);
}

.dh-btn--danger {
  border-color: var(--color-cinnabar);
  background: var(--color-danger-soft);
  color: var(--color-cinnabar-hover);
}

.dh-rate-select {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  color: var(--color-ink-muted);
}

.dh-rate-select select {
  min-height: 44px;
  padding: 0.3rem 0.55rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-ink);
}

.dh-tone-guide {
  width: 100%;
  padding: 0.85rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.dh-tone-guide__title {
  display: block;
  margin-bottom: 0.6rem;
  font-size: 0.84rem;
}

.dh-tone-guide__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(5.2rem, 1fr));
  gap: 0.4rem;
}

.dh-tone-card {
  display: grid;
  gap: 0.15rem;
  padding: 0.45rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xs);
  background: var(--color-paper);
  text-align: center;
}

.dh-tone-card__mark {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-jade);
}

.dh-tone-card__pitch {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--color-cinnabar);
}

.dh-tone-card small {
  font-size: 0.68rem;
  color: var(--color-ink-muted);
}

.dh-tone-card em {
  font-style: normal;
  font-size: 0.72rem;
}

.dh-dialogue-panel {
  display: grid;
  gap: 1rem;
}

.dh-feed {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  min-height: 15rem;
  max-height: 24rem;
  overflow-y: auto;
  padding-right: 0.25rem;
}

.dh-turn {
  max-width: 88%;
  padding: 0.85rem 1rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-line);
  background: var(--color-paper);
}

.dh-turn--student {
  align-self: flex-end;
  background: var(--color-jade-soft);
  border-color: var(--color-line-jade);
}

.dh-turn__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.25rem;
}

.dh-turn__speaker {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--color-jade-hover);
}

.dh-turn__listen {
  min-height: 44px;
  min-width: 44px;
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-jade-hover);
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.dh-turn__hanzi {
  margin: 0;
  font-size: 1.06rem;
  font-weight: 600;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.dh-turn__pinyin {
  margin: 0.25rem 0 0;
  font-size: 0.85rem;
  color: var(--color-jade-hover);
  overflow-wrap: anywhere;
}

.dh-turn__english {
  margin: 0.2rem 0 0;
  font-size: 0.82rem;
  color: var(--color-ink-muted);
  overflow-wrap: anywhere;
}

.dh-thinking {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-jade);
  font-size: 0.86rem;
  font-weight: 700;
}

.dh-thinking__dot {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: var(--color-jade);
}

.dh-inspector {
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-md);
  background: var(--color-paper-tint);
  padding: 0.9rem;
  display: grid;
  gap: 0.75rem;
}

.dh-inspector__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.dh-inspector__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.dh-tab-btn {
  padding: 0.35rem 0.75rem;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-ink-muted);
  font-size: 0.78rem;
}

.dh-tab-btn.is-active {
  border-color: var(--color-jade);
  background: var(--color-jade);
  color: var(--color-surface);
}

.dh-inspector__text {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.6;
}

.dh-tone-markers {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.5rem;
}

.dh-tone-markers__label {
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--color-ink-muted);
}

.dh-tone-marker-pill {
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-pill);
  border: 1px solid var(--color-line-jade);
  background: var(--color-surface);
  font-size: 0.76rem;
  color: var(--color-jade-hover);
}

.dh-vocab-hint {
  margin: 0 0 0.45rem;
  font-size: 0.78rem;
  color: var(--color-ink-muted);
}

.dh-vocab-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.dh-vocab-pill {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0.45rem 0.75rem;
  border: 1px solid var(--color-line-jade);
  background: var(--color-surface);
  text-align: left;
}

.dh-vocab-pill span {
  font-size: 0.76rem;
  color: var(--color-jade);
}

.dh-vocab-pill small {
  font-size: 0.72rem;
  color: var(--color-ink-muted);
}

.dh-suggestions {
  display: grid;
  gap: 0.55rem;
}

.dh-suggestions__label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-ink-muted);
}

.dh-suggestions__list {
  display: grid;
  gap: 0.55rem;
}

.dh-suggestion-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  padding: 0.65rem 0.8rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
}

.dh-suggestion-card__text {
  display: grid;
  gap: 0.12rem;
  min-width: 0;
  flex: 1 1 14rem;
}

.dh-suggestion-card__pinyin {
  font-size: 0.8rem;
  color: var(--color-jade);
}

.dh-suggestion-card__text small {
  font-size: 0.76rem;
  color: var(--color-ink-muted);
}

.dh-suggestion-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.dh-chip-btn {
  padding: 0.4rem 0.75rem;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  font-size: 0.78rem;
}

.dh-chip-btn--primary {
  border-color: var(--color-jade);
  background: var(--color-jade);
  color: var(--color-surface);
}

.dh-mic-notice {
  margin: 0;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--color-gold);
  border-radius: var(--radius-sm);
  background: var(--color-gold-soft);
  font-size: 0.8rem;
  color: var(--color-ink);
}

.dh-composer {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0.6rem;
  align-items: center;
  padding-top: 0.65rem;
  border-top: 1px solid var(--color-line);
}

.dh-mic-btn {
  border: 1px solid var(--color-jade);
  background: var(--color-surface);
  color: var(--color-jade);
}

.dh-mic-btn:disabled {
  border-color: var(--color-line);
  color: var(--color-ink-muted);
  opacity: 0.55;
  cursor: not-allowed;
}

.dh-mic-btn.is-listening {
  border-color: var(--color-cinnabar);
  background: var(--color-cinnabar);
  color: var(--color-surface);
}

.dh-composer__input {
  width: 100%;
  min-height: 44px;
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  resize: vertical;
}

.dh-composer__send {
  padding: 0.55rem 1.1rem;
  border: 1px solid var(--color-jade);
  background: var(--color-jade);
  color: var(--color-surface);
}

.dh-composer__send:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.dh-recs-panel {
  display: grid;
  gap: 1rem;
}

.dh-recs-panel__heading {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.15rem;
}

.dh-recs-group {
  display: grid;
  gap: 0.6rem;
}

.dh-recs-group__title {
  margin: 0;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-ink-muted);
}

.dh-rec-card {
  display: grid;
  gap: 0.25rem;
  min-height: 44px;
  padding: 0.75rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
  text-decoration: none;
  color: var(--color-ink);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.dh-rec-card:hover {
  border-color: var(--color-jade);
  background: var(--color-jade-soft);
}

.dh-rec-card__head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
}

.dh-rec-card__rating {
  flex: none;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-gold-ink);
}

.dh-rec-card__sub {
  margin: 0;
  font-size: 0.78rem;
  color: var(--color-ink-muted);
  overflow-wrap: anywhere;
}

.dh-rec-card__cta {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-jade-hover);
}

@media (max-width: 68rem) {
  .dh-studio__grid {
    grid-template-columns: minmax(16rem, 0.85fr) minmax(0, 1.35fr);
  }

  .dh-recs-panel {
    grid-column: 1 / -1;
  }
}

@media (max-width: 48rem) {
  .dh-studio {
    width: min(100% - 1.25rem, var(--content-max, 1280px));
  }

  .dh-studio__grid,
  .dh-studio--compact .dh-studio__grid {
    grid-template-columns: 1fr;
  }

  .dh-tone-guide__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dh-composer {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .dh-composer__send {
    grid-column: 1 / -1;
    width: 100%;
  }
}
</style>
