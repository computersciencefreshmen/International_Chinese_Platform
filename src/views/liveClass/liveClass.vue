<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import defaultAvatar from '@/assets/student/avatar-default.svg'
import {
  completeClassroom,
  createClassroomTicket,
  getClassroomJoinInfo,
  getClassroomMessages
} from '@/api/platform'
import { useUserStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { locale, t } = useI18n()
const { t: lt } = useI18n({
  useScope: 'local',
  inheritLocale: true,
  messages: {
    zh: {
      studioEyebrow: '1 对 1 实时课堂',
      elapsedLabel: '课堂计时',
      statusOpen: '进行中',
      statusClosed: '已结束',
      statusScheduled: '准备中',
      mediaActive: '音视频已连接',
      mediaStandby: '文字与笔记模式',
      tabChat: '课堂消息',
      tabNotes: '共享笔记',
      sideTabsLabel: '课堂侧栏面板',
      remoteVideoLabel: '对方课堂视频画面',
      localVideoLabel: '本地摄像头预览',
      notesEyebrow: '课堂板书与词句',
      notesTitle: '共享课程笔记',
      notesPlaceholder:
        '在此记录本节课生词、句型、发音要点与作业提示，双方实时同步…',
      notesSync: '立即同步',
      notesSyncedAt: '最近更新：{time}',
      notesExport: '导出 .md 笔记',
      notesExported: '已导出课堂笔记文件。',
      notesEmptyHint: '暂无笔记内容，可直接输入或导出当前课堂聊天记录。',
      hangUp: '结束音视频',
      mediaErrorTitle: '音视频设备暂不可用',
      mediaRetry: '重试设备',
      mediaDismiss: '仅用文字与笔记',
      classroomClosedTitle: '本堂课程已结束',
      classroomClosedBody:
        '课堂已归档关闭，无法继续发送实时消息。你可以先导出本节课的共享笔记，再返回工作台。',
      returnWorkspace: '返回工作台',
      reconnectNow: '立即重连'
    },
    en: {
      studioEyebrow: '1-ON-1 LIVE STUDIO',
      elapsedLabel: 'Elapsed',
      statusOpen: 'Live',
      statusClosed: 'Completed',
      statusScheduled: 'Preparing',
      mediaActive: 'A/V connected',
      mediaStandby: 'Text & notes mode',
      tabChat: 'Chat',
      tabNotes: 'Shared notes',
      sideTabsLabel: 'Classroom sidebar panels',
      remoteVideoLabel: 'Remote participant video',
      localVideoLabel: 'Local camera preview',
      notesEyebrow: 'PHRASE BOARD',
      notesTitle: 'Shared lesson notes',
      notesPlaceholder:
        'Capture vocabulary, sentence patterns, tone tips and takeaways — synced live for both participants…',
      notesSync: 'Sync now',
      notesSyncedAt: 'Updated: {time}',
      notesExport: 'Export .md',
      notesExported: 'Lesson notes exported.',
      notesEmptyHint:
        'No notes yet. Type notes above or export the session recap.',
      hangUp: 'End A/V call',
      mediaErrorTitle: 'Camera or microphone unavailable',
      mediaRetry: 'Retry media',
      mediaDismiss: 'Continue with text & notes',
      classroomClosedTitle: 'Classroom session ended',
      classroomClosedBody:
        'This classroom has been completed and closed. Export your shared lesson notes before returning to your workspace.',
      returnWorkspace: 'Return to workspace',
      reconnectNow: 'Reconnect now'
    }
  }
})
const classroomId = computed(() =>
  String(route.query.classroomId || route.params.classroomId || '')
)
const joinInfo = ref(null)
const messages = ref([])
const hasMoreHistory = ref(false)
const nextBefore = ref(null)
const loadingEarlier = ref(false)
const loading = ref(true)
const errorMessage = ref('')
const connectionError = ref('')
const mediaError = ref('')
const reconnectExhausted = ref(false)
const connectionStatus = ref('connecting')
const classroomStatus = ref('scheduled')
const classroomReady = ref(false)
const onlineUserIds = ref([])
const raisedHands = ref([])
const activeSideTab = ref('chat')
const noteContent = ref('')
const noteUpdatedAt = ref(null)
const noteUpdatedBy = ref(null)
const elapsedSeconds = ref(0)
const chatInput = ref('')
const chatBody = ref(null)
const localVideo = ref(null)
const remoteVideo = ref(null)
const localStream = ref(null)
const remoteStream = ref(null)
const peerConnection = ref(null)
const pendingOffer = ref(null)
const incomingCallVisible = ref(false)
const microphoneEnabled = ref(false)
const cameraEnabled = ref(false)
const completing = ref(false)

let socket = null
let pingTimer = null
let reconnectTimer = null
let elapsedTimer = null
let noteSyncTimer = null
let reconnectAttempts = 0
let intentionalClose = false
let pendingCandidates = []

const localizedError = (error, fallbackKey) =>
  locale.value === 'zh' && error?.response?.data?.msg
    ? error.response.data.msg
    : t(fallbackKey)

const me = computed(() => userStore.profile || {})
const otherParticipant = computed(() =>
  joinInfo.value?.participants.find(
    (participant) => participant.id !== me.value.id
  )
)
const otherOnline = computed(() =>
  onlineUserIds.value.includes(otherParticipant.value?.id)
)
const connectionLabel = computed(() =>
  ['connecting', 'open', 'reconnecting', 'closed'].includes(
    connectionStatus.value
  )
    ? t(`liveClass.statuses.${connectionStatus.value}`)
    : connectionStatus.value
)
const canSend = computed(
  () =>
    classroomStatus.value !== 'closed' &&
    socket?.readyState === WebSocket.OPEN &&
    chatInput.value.trim()
)
const formattedElapsed = computed(() => {
  const total = Math.max(0, elapsedSeconds.value)
  const hrs = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const pad = (value) => String(value).padStart(2, '0')
  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`
})
const hasActiveMedia = computed(() =>
  Boolean(peerConnection.value || remoteStream.value || localStream.value)
)

function startElapsedTimer() {
  if (elapsedTimer) return
  elapsedTimer = window.setInterval(() => {
    if (classroomStatus.value === 'open') {
      elapsedSeconds.value += 1
    }
  }, 1000)
}

function stopElapsedTimer() {
  window.clearInterval(elapsedTimer)
  elapsedTimer = null
}

function formatTime(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

function socketUrl(path) {
  const url = new URL(path, window.location.origin)
  url.protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.toString()
}

function sendEvent(event) {
  if (socket?.readyState !== WebSocket.OPEN) return false
  socket.send(JSON.stringify(event))
  return true
}

async function scrollChat() {
  await nextTick()
  chatBody.value?.scrollTo({
    top: chatBody.value.scrollHeight,
    behavior: 'smooth'
  })
}

function upsertMessage(message) {
  if (!message || messages.value.some((item) => item.id === message.id)) return
  messages.value.push(message)
  messages.value.sort((left, right) =>
    String(left.createdAt).localeCompare(String(right.createdAt))
  )
  scrollChat()
}

async function syncHistory() {
  const history = await getClassroomMessages(classroomId.value, { limit: 100 })
  const hadMessages = messages.value.length > 0
  const merged = new Map(
    [...messages.value, ...(history.items || [])].map((message) => [
      message.id,
      message
    ])
  )
  messages.value = [...merged.values()].sort((left, right) =>
    String(left.createdAt).localeCompare(String(right.createdAt))
  )
  if (!hadMessages) {
    hasMoreHistory.value = Boolean(history.hasMore)
    nextBefore.value = history.nextBefore || null
  }
  await scrollChat()
}

async function loadEarlierMessages() {
  if (!hasMoreHistory.value || !nextBefore.value || loadingEarlier.value) return
  loadingEarlier.value = true
  const container = chatBody.value
  const previousScrollHeight = container?.scrollHeight || 0
  try {
    const history = await getClassroomMessages(classroomId.value, {
      limit: 100,
      before: nextBefore.value
    })
    const merged = new Map(
      [...(history.items || []), ...messages.value].map((message) => [
        message.id,
        message
      ])
    )
    messages.value = [...merged.values()].sort((left, right) =>
      String(left.createdAt).localeCompare(String(right.createdAt))
    )
    hasMoreHistory.value = Boolean(history.hasMore)
    nextBefore.value = history.nextBefore || null
    await nextTick()
    if (container) {
      container.scrollTop += container.scrollHeight - previousScrollHeight
    }
  } catch (error) {
    ElMessage.error(
      localizedError(error, 'liveClass.messages.loadEarlierFailed')
    )
  } finally {
    loadingEarlier.value = false
  }
}

async function flushCandidates() {
  if (!peerConnection.value?.remoteDescription) return
  for (const candidate of pendingCandidates) {
    await peerConnection.value.addIceCandidate(candidate).catch(() => {})
  }
  pendingCandidates = []
}

async function ensurePeer() {
  if (peerConnection.value) return peerConnection.value
  const peer = new RTCPeerConnection({
    iceServers: joinInfo.value?.iceServers || []
  })
  peer.onicecandidate = ({ candidate }) => {
    if (!otherParticipant.value) return
    sendEvent({
      type: 'rtc.candidate',
      targetUserId: otherParticipant.value.id,
      candidate: candidate?.toJSON() || null
    })
  }
  peer.ontrack = ({ streams }) => {
    remoteStream.value = streams[0]
    if (remoteVideo.value) remoteVideo.value.srcObject = streams[0]
  }
  peer.onconnectionstatechange = () => {
    if (['failed', 'closed'].includes(peer.connectionState)) {
      remoteStream.value = null
    }
  }
  if (localStream.value) {
    for (const track of localStream.value.getTracks()) {
      peer.addTrack(track, localStream.value)
    }
  }
  peerConnection.value = peer
  return peer
}

async function startMedia() {
  if (localStream.value) return localStream.value
  if (!navigator.mediaDevices?.getUserMedia) {
    const message = t('liveClass.messages.mediaUnsupported')
    mediaError.value = message
    throw new Error(message)
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: { width: { ideal: 1280 }, height: { ideal: 720 } }
    })
    mediaError.value = ''
    localStream.value = stream
    microphoneEnabled.value = stream
      .getAudioTracks()
      .some((track) => track.enabled)
    cameraEnabled.value = stream.getVideoTracks().some((track) => track.enabled)
    if (localVideo.value) localVideo.value.srcObject = stream
    return stream
  } catch (error) {
    mediaError.value = localizedError(error, 'liveClass.messages.mediaFailed')
    throw error
  }
}

function cleanupMediaSession() {
  if (peerConnection.value) {
    peerConnection.value.onicecandidate = null
    peerConnection.value.ontrack = null
    peerConnection.value.onconnectionstatechange = null
    peerConnection.value.close()
    peerConnection.value = null
  }
  remoteStream.value = null
  if (remoteVideo.value) remoteVideo.value.srcObject = null
  for (const track of localStream.value?.getTracks() || []) track.stop()
  localStream.value = null
  if (localVideo.value) localVideo.value.srcObject = null
  microphoneEnabled.value = false
  cameraEnabled.value = false
  pendingOffer.value = null
  incomingCallVisible.value = false
  pendingCandidates = []
}

async function startCall() {
  if (!otherOnline.value) {
    ElMessage.info(t('liveClass.messages.otherNotOnline'))
    return
  }
  try {
    await startMedia()
    const peer = await ensurePeer()
    const offer = await peer.createOffer()
    await peer.setLocalDescription(offer)
    sendEvent({
      type: 'rtc.offer',
      targetUserId: otherParticipant.value.id,
      description: peer.localDescription.toJSON()
    })
  } catch (error) {
    ElMessage.error(localizedError(error, 'liveClass.messages.mediaFailed'))
  }
}

async function acceptCall() {
  if (!pendingOffer.value) return
  try {
    await startMedia()
    const peer = await ensurePeer()
    await peer.setRemoteDescription(pendingOffer.value.description)
    await flushCandidates()
    const answer = await peer.createAnswer()
    await peer.setLocalDescription(answer)
    sendEvent({
      type: 'rtc.answer',
      targetUserId: pendingOffer.value.fromUserId,
      description: peer.localDescription.toJSON()
    })
    incomingCallVisible.value = false
    pendingOffer.value = null
  } catch (error) {
    ElMessage.error(localizedError(error, 'liveClass.messages.acceptFailed'))
  }
}

function declineCall() {
  pendingOffer.value = null
  incomingCallVisible.value = false
}

async function handleRtcEvent(event) {
  if (event.fromUserId !== otherParticipant.value?.id) return
  if (event.type === 'rtc.offer') {
    pendingOffer.value = event
    incomingCallVisible.value = true
    return
  }
  if (event.type === 'rtc.answer') {
    const peer = await ensurePeer()
    await peer.setRemoteDescription(event.description)
    await flushCandidates()
    return
  }
  if (event.type === 'rtc.candidate' && event.candidate) {
    const candidate = new RTCIceCandidate(event.candidate)
    if (peerConnection.value?.remoteDescription) {
      await peerConnection.value.addIceCandidate(candidate).catch(() => {})
    } else {
      pendingCandidates.push(candidate)
    }
  }
}

function handleSocketEvent(event) {
  if (event.type === 'presence.snapshot') {
    classroomStatus.value = 'open'
    classroomReady.value = true
    startElapsedTimer()
    onlineUserIds.value = event.onlineUserIds || []
    if (Array.isArray(event.raisedHands)) {
      raisedHands.value = [...event.raisedHands]
    }
    if (event.sharedNote && typeof event.sharedNote === 'object') {
      noteContent.value = event.sharedNote.content ?? ''
      noteUpdatedAt.value = event.sharedNote.updatedAt ?? null
      noteUpdatedBy.value = event.sharedNote.updatedBy ?? null
    }
    return
  }
  if (event.type === 'presence.joined' || event.type === 'presence.left') {
    onlineUserIds.value = event.onlineUserIds || []
    if (
      event.type === 'presence.left' &&
      event.user?.id === otherParticipant.value?.id
    ) {
      pendingOffer.value = null
      incomingCallVisible.value = false
    }
    return
  }
  if (event.type === 'chat.message') {
    upsertMessage(event.message)
    return
  }
  if (event.type === 'hand.raise') {
    const next = new Set(raisedHands.value)
    if (event.raised) next.add(event.user.id)
    else next.delete(event.user.id)
    raisedHands.value = [...next]
    return
  }
  if (event.type === 'note.update') {
    if (
      event.updatedBy !== me.value.id ||
      noteContent.value === '' ||
      event.content === noteContent.value
    ) {
      noteContent.value = event.content ?? ''
    }
    noteUpdatedAt.value = event.updatedAt || event.sentAt || null
    noteUpdatedBy.value = event.updatedBy || null
    return
  }
  if (event.type === 'classroom.closed') {
    classroomStatus.value = 'closed'
    classroomReady.value = false
    intentionalClose = true
    stopElapsedTimer()
    window.clearTimeout(reconnectTimer)
    window.clearInterval(pingTimer)
    connectionStatus.value = 'closed'
    cleanupMediaSession()
    return
  }
  if (event.type.startsWith('rtc.')) {
    handleRtcEvent(event).catch(() => {
      ElMessage.error(t('liveClass.messages.rtcFailed'))
    })
    return
  }
  if (event.type === 'error') {
    ElMessage.warning(
      locale.value === 'zh' && event.message
        ? event.message
        : t('liveClass.messages.eventFailed')
    )
  }
}

function scheduleReconnect() {
  if (intentionalClose) return
  if (reconnectAttempts >= 5) {
    connectionStatus.value = 'closed'
    reconnectExhausted.value = true
    connectionError.value = t('liveClass.messages.reconnectExhausted')
    return
  }
  reconnectExhausted.value = false
  connectionStatus.value = 'reconnecting'
  if (!connectionError.value) {
    connectionError.value = t('liveClass.messages.connectionInterrupted')
  }
  const delay = Math.min(1000 * 2 ** reconnectAttempts, 10_000)
  reconnectAttempts += 1
  reconnectTimer = window.setTimeout(connectSocket, delay)
}

function closeCurrentSocket() {
  const previous = socket
  socket = null
  window.clearInterval(pingTimer)
  pingTimer = null
  if (previous) {
    try {
      previous.close(1000, 'Reconnecting socket')
    } catch {
      // Ignore close failures on already closed sockets.
    }
  }
}

async function connectSocket() {
  window.clearTimeout(reconnectTimer)
  try {
    const ticket = await createClassroomTicket(classroomId.value)
    if (intentionalClose) return
    closeCurrentSocket()
    const currentSocket = new WebSocket(
      ticket.websocketUrl || socketUrl(ticket.websocketPath)
    )
    socket = currentSocket
    currentSocket.addEventListener('open', () => {
      if (socket !== currentSocket) return
      connectionStatus.value = 'open'
      if (classroomStatus.value === 'scheduled') {
        classroomStatus.value = 'open'
      }
      startElapsedTimer()
      reconnectAttempts = 0
      reconnectExhausted.value = false
      connectionError.value = ''
      errorMessage.value = ''
      window.clearTimeout(reconnectTimer)
      window.clearInterval(pingTimer)
      pingTimer = window.setInterval(
        () => sendEvent({ type: 'ping', nonce: String(Date.now()) }),
        20_000
      )
      syncHistory().catch(() => {})
    })
    currentSocket.addEventListener('message', ({ data }) => {
      if (socket !== currentSocket) return
      try {
        handleSocketEvent(JSON.parse(data))
      } catch {
        ElMessage.warning(t('liveClass.messages.unparseableEvent'))
      }
    })
    currentSocket.addEventListener('close', () => {
      if (socket !== currentSocket) return
      classroomReady.value = false
      window.clearInterval(pingTimer)
      if (classroomStatus.value !== 'closed') {
        scheduleReconnect()
      }
    })
    currentSocket.addEventListener('error', () => {
      if (socket !== currentSocket) return
      connectionStatus.value = 'reconnecting'
    })
  } catch (error) {
    connectionError.value = localizedError(
      error,
      'liveClass.messages.ticketFailed'
    )
    scheduleReconnect()
  }
}

async function reconnectManually() {
  if (intentionalClose) return
  window.clearTimeout(reconnectTimer)
  reconnectAttempts = 0
  reconnectExhausted.value = false
  connectionError.value = ''
  connectionStatus.value = 'connecting'
  await connectSocket()
}

async function initialize() {
  if (!classroomId.value) {
    errorMessage.value = t('liveClass.messages.missingClassroomId')
    loading.value = false
    return
  }
  loading.value = true
  errorMessage.value = ''
  connectionError.value = ''
  reconnectExhausted.value = false
  reconnectAttempts = 0
  intentionalClose = false
  try {
    const [info, history] = await Promise.all([
      getClassroomJoinInfo(classroomId.value),
      getClassroomMessages(classroomId.value, { limit: 100 })
    ])
    joinInfo.value = info
    messages.value = history.items || []
    hasMoreHistory.value = Boolean(history.hasMore)
    nextBefore.value = history.nextBefore || null
    await connectSocket()
    await scrollChat()
  } catch (error) {
    errorMessage.value = localizedError(error, 'liveClass.messages.loadFailed')
  } finally {
    loading.value = false
  }
}

function sendChat() {
  const content = chatInput.value.trim()
  if (!content) return
  const sent = sendEvent({
    type: 'chat.message',
    clientMessageId: crypto.randomUUID(),
    content
  })
  if (sent) chatInput.value = ''
  else ElMessage.warning(t('liveClass.messages.socketNotReady'))
}

function toggleHand() {
  const raised = !raisedHands.value.includes(me.value.id)
  sendEvent({ type: 'hand.raise', raised })
}

function syncSharedNoteNow() {
  if (classroomStatus.value === 'closed') return
  window.clearTimeout(noteSyncTimer)
  sendEvent({
    type: 'note.update',
    content: noteContent.value.slice(0, 4000)
  })
}

function handleNoteInput() {
  window.clearTimeout(noteSyncTimer)
  noteSyncTimer = window.setTimeout(() => {
    syncSharedNoteNow()
  }, 350)
}

function exportLessonNotes() {
  const room = joinInfo.value?.roomCode || classroomId.value || 'classroom'
  const lines = [
    `# ${t('liveClass.title')} (${room})`,
    '',
    `- Date: ${new Date().toISOString()}`,
    `- Participants: ${(joinInfo.value?.participants || [])
      .map((p) => `${p.displayName} (${p.role})`)
      .join(', ')}`,
    '',
    `## ${lt('notesTitle')}`,
    '',
    noteContent.value.trim() || lt('notesEmptyHint'),
    '',
    `## ${t('liveClass.chatTitle')}`,
    ''
  ]
  for (const item of messages.value) {
    lines.push(
      `- **${item.sender?.displayName || t('liveClass.systemSender')}** (${formatTime(item.createdAt)}): ${item.content}`
    )
  }
  const blob = new Blob([lines.join('\n')], {
    type: 'text/markdown;charset=utf-8'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `classroom-${room}-notes.md`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  ElMessage.success(lt('notesExported'))
}

function toggleTrack(kind) {
  const track = localStream.value
    ?.getTracks()
    .find((item) => item.kind === kind)
  if (!track) {
    startMedia().catch((error) => {
      ElMessage.error(localizedError(error, 'liveClass.messages.mediaFailed'))
    })
    return
  }
  track.enabled = !track.enabled
  if (kind === 'audio') microphoneEnabled.value = track.enabled
  if (kind === 'video') cameraEnabled.value = track.enabled
}

function leaveClassroom() {
  intentionalClose = true
  stopElapsedTimer()
  socket?.close(1000, 'User left classroom')
  router.push(
    userStore.role === 'teacher' ? '/teacher/teachingDocking' : '/student/home'
  )
}

async function finishClassroom() {
  if (classroomStatus.value !== 'open' || completing.value) return

  try {
    await ElMessageBox.confirm(
      t('liveClass.messages.finishConfirmBody'),
      t('liveClass.messages.finishConfirmTitle'),
      {
        confirmButtonText: t('liveClass.messages.finishConfirmButton'),
        cancelButtonText: t('liveClass.messages.finishCancelButton')
      }
    )
  } catch {
    return
  }

  completing.value = true
  try {
    await completeClassroom(classroomId.value)
    classroomStatus.value = 'closed'
    ElMessage.success(t('liveClass.messages.finished'))
    leaveClassroom()
  } catch (error) {
    ElMessage.error(localizedError(error, 'liveClass.messages.finishFailed'))
  } finally {
    completing.value = false
  }
}

onMounted(initialize)
onBeforeUnmount(() => {
  intentionalClose = true
  stopElapsedTimer()
  window.clearTimeout(reconnectTimer)
  window.clearTimeout(noteSyncTimer)
  window.clearInterval(pingTimer)
  socket?.close(1000, 'Page unmounted')
  cleanupMediaSession()
})
</script>

<template>
  <div class="classroom-shell">
    <header class="classroom-header">
      <div>
        <span class="room-code"
          >{{ t('liveClass.roomCodePrefix') }}
          {{ joinInfo?.roomCode || '------' }}</span
        >
        <h1>{{ t('liveClass.title') }}</h1>
        <span class="session-timer tabular-nums" aria-live="off">
          {{ lt('elapsedLabel') }} · {{ formattedElapsed }}
        </span>
      </div>
      <div class="connection-pill" :class="connectionStatus" aria-live="polite">
        <i aria-hidden="true"></i>
        <span>
          {{
            classroomStatus === 'closed' ? lt('statusClosed') : connectionLabel
          }}
          · {{ t('liveClass.onlineCount', { count: onlineUserIds.length }) }}
        </span>
      </div>
      <div class="header-actions">
        <el-button
          v-if="connectionStatus !== 'open' && classroomStatus !== 'closed'"
          plain
          @click="reconnectManually"
        >
          {{ lt('reconnectNow') }}
        </el-button>
        <el-button plain @click="leaveClassroom">{{
          t('liveClass.leave')
        }}</el-button>
        <el-button
          type="danger"
          :disabled="classroomStatus !== 'open'"
          :loading="completing"
          @click="finishClassroom"
        >
          {{ t('liveClass.finish') }}
        </el-button>
      </div>
    </header>

    <section
      v-if="classroomStatus === 'closed'"
      class="connection-alert connection-alert--closed"
      role="status"
      aria-live="polite"
    >
      <span class="connection-alert__mark" aria-hidden="true">✓</span>
      <div>
        <strong>{{ lt('classroomClosedTitle') }}</strong>
        <p>{{ lt('classroomClosedBody') }}</p>
      </div>
      <div class="closed-actions">
        <button type="button" @click="exportLessonNotes">
          {{ lt('notesExport') }}
        </button>
        <button type="button" @click="leaveClassroom">
          {{ lt('returnWorkspace') }}
        </button>
      </div>
    </section>

    <section
      v-else-if="connectionError && !loading && !errorMessage"
      class="connection-alert"
      :class="{ 'connection-alert--exhausted': reconnectExhausted }"
      role="status"
      aria-live="polite"
    >
      <span class="connection-alert__mark" aria-hidden="true">!</span>
      <div>
        <strong>
          {{
            reconnectExhausted
              ? t('liveClass.connectionLostTitle')
              : t('liveClass.reconnectingTitle')
          }}
        </strong>
        <p>{{ connectionError }}</p>
        <p v-if="reconnectExhausted" class="connection-alert__advice">
          {{ t('liveClass.reconnectAdvice') }}
        </p>
      </div>
      <button type="button" @click="reconnectManually">
        {{ t('liveClass.manualReconnect') }}
      </button>
    </section>

    <section
      v-if="mediaError && !loading && !errorMessage"
      class="connection-alert"
      role="alert"
    >
      <span class="connection-alert__mark" aria-hidden="true">!</span>
      <div>
        <strong>{{ lt('mediaErrorTitle') }}</strong>
        <p>{{ mediaError }}</p>
      </div>
      <div class="closed-actions">
        <button type="button" @click="startMedia">
          {{ lt('mediaRetry') }}
        </button>
        <button type="button" @click="mediaError = ''">
          {{ lt('mediaDismiss') }}
        </button>
      </div>
    </section>

    <el-skeleton v-if="loading" class="page-state" :rows="12" animated />
    <el-result v-else-if="errorMessage" icon="error" :title="errorMessage">
      <template #extra>
        <el-button type="primary" @click="initialize">{{
          t('liveClass.reload')
        }}</el-button>
      </template>
    </el-result>

    <div v-else class="classroom-grid">
      <section class="video-workspace">
        <div class="remote-stage">
          <video
            ref="remoteVideo"
            autoplay
            playsinline
            :aria-label="lt('remoteVideoLabel')"
          ></video>
          <div v-if="!remoteStream" class="participant-placeholder">
            <img :src="otherParticipant?.avatarUrl || defaultAvatar" alt="" />
            <strong>{{ otherParticipant?.displayName }}</strong>
            <span>{{
              otherOnline
                ? t('liveClass.otherOnlineHint')
                : t('liveClass.otherWaitingHint')
            }}</span>
          </div>
          <div
            v-if="raisedHands.includes(otherParticipant?.id)"
            class="hand-badge"
            role="status"
          >
            {{ t('liveClass.handRaisedBadge') }}
          </div>
          <span class="participant-label">
            {{
              otherParticipant?.role === 'teacher'
                ? t('liveClass.roles.teacher')
                : t('liveClass.roles.student')
            }}
          </span>
        </div>

        <div class="local-stage">
          <video
            ref="localVideo"
            autoplay
            playsinline
            muted
            :aria-label="lt('localVideoLabel')"
          ></video>
          <div v-if="!localStream" class="local-placeholder">
            <img :src="me.avatarUrl || defaultAvatar" alt="" />
          </div>
          <span>{{
            t('liveClass.meLabel', { name: me.displayName || '' })
          }}</span>
        </div>

        <nav
          class="media-controls"
          :aria-label="t('liveClass.mediaControlsAria')"
        >
          <button
            type="button"
            :disabled="classroomStatus === 'closed'"
            @click="toggleTrack('audio')"
          >
            {{
              microphoneEnabled ? t('liveClass.micOff') : t('liveClass.micOn')
            }}
          </button>
          <button
            type="button"
            :disabled="classroomStatus === 'closed'"
            @click="toggleTrack('video')"
          >
            {{ cameraEnabled ? t('liveClass.camOff') : t('liveClass.camOn') }}
          </button>
          <button
            type="button"
            :disabled="!otherOnline || classroomStatus === 'closed'"
            @click="startCall"
          >
            {{ t('liveClass.startCall') }}
          </button>
          <button
            v-if="hasActiveMedia"
            type="button"
            @click="cleanupMediaSession"
          >
            {{ lt('hangUp') }}
          </button>
          <button
            type="button"
            :disabled="classroomStatus === 'closed'"
            :class="{ active: raisedHands.includes(me.id) }"
            :aria-pressed="raisedHands.includes(me.id)"
            @click="toggleHand"
          >
            {{
              raisedHands.includes(me.id)
                ? t('liveClass.lowerHand')
                : t('liveClass.raiseHand')
            }}
          </button>
        </nav>
      </section>

      <aside class="chat-panel">
        <header class="side-header">
          <div
            class="side-tabs"
            role="tablist"
            :aria-label="lt('sideTabsLabel')"
          >
            <button
              id="classroom-tab-chat"
              type="button"
              role="tab"
              aria-controls="classroom-panel-chat"
              :aria-selected="activeSideTab === 'chat'"
              :class="{ active: activeSideTab === 'chat' }"
              @click="activeSideTab = 'chat'"
            >
              {{ lt('tabChat') }} ({{ messages.length }})
            </button>
            <button
              id="classroom-tab-notes"
              type="button"
              role="tab"
              aria-controls="classroom-panel-notes"
              :aria-selected="activeSideTab === 'notes'"
              :class="{ active: activeSideTab === 'notes' }"
              @click="activeSideTab = 'notes'"
            >
              {{ lt('tabNotes') }}
            </button>
          </div>
          <button type="button" class="export-btn" @click="exportLessonNotes">
            {{ lt('notesExport') }}
          </button>
        </header>

        <template v-if="activeSideTab === 'chat'">
          <div
            id="classroom-panel-chat"
            ref="chatBody"
            class="message-list"
            role="tabpanel"
            aria-labelledby="classroom-tab-chat"
            aria-live="polite"
          >
            <button
              v-if="hasMoreHistory"
              type="button"
              class="load-earlier-btn"
              :disabled="loadingEarlier"
              data-testid="load-earlier-messages"
              @click="loadEarlierMessages"
            >
              {{
                loadingEarlier
                  ? t('liveClass.loadingEarlier')
                  : t('liveClass.loadEarlier')
              }}
            </button>
            <article
              v-for="messageItem in messages"
              :key="messageItem.id"
              :class="{ mine: messageItem.senderId === me.id }"
            >
              <div class="message-meta">
                <strong>{{
                  messageItem.sender?.displayName || t('liveClass.systemSender')
                }}</strong>
                <time class="tabular-nums" :datetime="messageItem.createdAt">
                  {{ formatTime(messageItem.createdAt) }}
                </time>
              </div>
              <p>{{ messageItem.content }}</p>
            </article>
            <el-empty
              v-if="messages.length === 0"
              :description="t('liveClass.emptyMessages')"
            />
          </div>
          <form class="chat-composer" @submit.prevent="sendChat">
            <el-input
              v-model="chatInput"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 5 }"
              maxlength="4000"
              show-word-limit
              :disabled="classroomStatus === 'closed'"
              :aria-label="t('liveClass.chatInputLabel')"
              :placeholder="t('liveClass.chatPlaceholder')"
              @keydown.enter.exact.prevent="sendChat"
            />
            <el-button type="primary" native-type="submit" :disabled="!canSend">
              {{ t('liveClass.sendButton') }}
            </el-button>
          </form>
        </template>

        <div
          v-else
          id="classroom-panel-notes"
          class="notes-workspace"
          role="tabpanel"
          aria-labelledby="classroom-tab-notes"
        >
          <div class="notes-head">
            <span>{{ lt('notesEyebrow') }}</span>
            <h2>{{ lt('notesTitle') }}</h2>
            <small v-if="noteUpdatedAt">
              {{ lt('notesSyncedAt', { time: formatTime(noteUpdatedAt) }) }}
            </small>
          </div>
          <el-input
            v-model="noteContent"
            type="textarea"
            :rows="12"
            maxlength="4000"
            show-word-limit
            :disabled="classroomStatus === 'closed'"
            :aria-label="lt('notesTitle')"
            :placeholder="lt('notesPlaceholder')"
            @input="handleNoteInput"
            @blur="syncSharedNoteNow"
          />
          <div class="notes-actions">
            <el-button
              type="primary"
              :disabled="
                classroomStatus === 'closed' || connectionStatus !== 'open'
              "
              @click="syncSharedNoteNow"
            >
              {{ lt('notesSync') }}
            </el-button>
            <el-button plain @click="exportLessonNotes">
              {{ lt('notesExport') }}
            </el-button>
          </div>
        </div>
      </aside>
    </div>

    <el-dialog
      v-model="incomingCallVisible"
      width="min(420px, calc(100vw - 24px))"
      align-center
      :close-on-click-modal="false"
      :title="t('liveClass.incomingCallTitle')"
    >
      <p>
        {{
          t('liveClass.incomingCallBody', {
            name: otherParticipant?.displayName || ''
          })
        }}
      </p>
      <template #footer>
        <el-button @click="declineCall">{{
          t('liveClass.declineCall')
        }}</el-button>
        <el-button type="primary" @click="acceptCall">{{
          t('liveClass.acceptCall')
        }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.classroom-shell {
  --night: var(--color-ink, #102a2f);
  --night-deep: #0b1f23;
  --jade-glow: #88cbb9;
  --amber: var(--color-gold, #b88a3b);
  min-width: 0;
  min-height: 100vh;
  padding: clamp(14px, 2.5vw, 34px);
  color: var(--color-surface, #fffdf7);
  background:
    radial-gradient(
      circle at 12% 10%,
      color-mix(in srgb, var(--color-jade, #2b665a) 26%, transparent),
      transparent 30%
    ),
    var(--night-deep);
  font-family: var(--font-display);
}

.classroom-header {
  display: grid;
  align-items: center;
  grid-template-columns: 1fr auto 1fr;
  gap: 18px;
  margin-bottom: 20px;
}

.classroom-header > div:first-child {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 12px 14px;
}

.classroom-header h1 {
  margin: 0;
  font-size: clamp(20px, 3vw, 30px);
}

.room-code {
  color: var(--jade-glow);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.session-timer {
  padding: 4px 10px;
  border: 1px solid rgba(255, 253, 247, 0.22);
  border-radius: var(--radius-pill, 999px);
  color: #f3dfb6;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.classroom-header :deep(.el-button) {
  justify-self: end;
  min-height: 44px;
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  justify-self: end;
  gap: 8px;
}

.connection-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #c3d5d4;
  font-family: var(--font-body);
  font-size: 0.75rem;
}

.connection-pill i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #8b9ba0;
}

.connection-pill.open i {
  background: var(--jade-glow);
  box-shadow: 0 0 0 5px rgba(136, 203, 185, 0.16);
}

.connection-pill.reconnecting i,
.connection-pill.connecting i {
  background: var(--amber);
  animation: blink 0.8s ease-in-out infinite alternate;
}

.connection-pill.closed i {
  background: var(--color-cinnabar, #b64738);
}

.connection-alert {
  display: grid;
  align-items: center;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  margin: 0 0 16px;
  border: 1px solid color-mix(in srgb, var(--amber) 48%, transparent);
  border-radius: var(--radius-sm, 10px);
  padding: 12px 14px;
  color: #f5dfbd;
  font-family: var(--font-body);
  background: rgba(113, 76, 28, 0.24);
}

.connection-alert--exhausted {
  border-color: color-mix(
    in srgb,
    var(--color-cinnabar, #b64738) 60%,
    transparent
  );
  color: #ffd7d0;
  background: rgba(121, 45, 37, 0.28);
}

.connection-alert--closed {
  border-color: color-mix(in srgb, var(--jade-glow) 50%, transparent);
  color: #e4f4ee;
  background: rgba(43, 102, 90, 0.28);
}

.closed-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.connection-alert__mark {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 50%;
  font-weight: 700;
}

.connection-alert strong {
  display: block;
  font-size: 0.9rem;
}

.connection-alert p {
  margin: 3px 0 0;
  color: #d7e4e2;
  font-size: 0.8125rem;
  line-height: 1.5;
}

.connection-alert .connection-alert__advice {
  color: #efc9c2;
}

.connection-alert button {
  min-width: 96px;
  min-height: 44px;
  border: 1px solid currentColor;
  border-radius: var(--radius-sm, 10px);
  padding: 0 15px;
  color: inherit;
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.connection-alert button:focus-visible,
.media-controls button:focus-visible,
.load-earlier-btn:focus-visible,
.side-tabs button:focus-visible,
.export-btn:focus-visible {
  outline: 3px solid var(--jade-glow);
  outline-offset: 2px;
}

.classroom-grid {
  display: grid;
  min-width: 0;
  min-height: calc(100vh - 140px);
  grid-template-columns: minmax(0, 1fr) minmax(300px, 400px);
  gap: 16px;
}

.video-workspace {
  position: relative;
  min-width: 0;
  min-height: 600px;
  overflow: hidden;
  border: 1px solid rgba(255, 253, 247, 0.14);
  border-radius: var(--radius-md, 16px);
  background: #08181c;
}

.remote-stage {
  position: relative;
}

.remote-stage,
.remote-stage video {
  width: 100%;
  height: 100%;
}

.remote-stage video {
  display: block;
  object-fit: cover;
}

.participant-placeholder,
.local-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  padding: 48px 16px 24px;
  text-align: center;
  background:
    linear-gradient(rgba(8, 24, 28, 0.84), rgba(8, 24, 28, 0.94)),
    repeating-linear-gradient(
      135deg,
      transparent 0 22px,
      rgba(255, 253, 247, 0.03) 22px 23px
    );
}

.participant-placeholder img {
  width: 108px;
  height: 108px;
  border: 2px solid color-mix(in srgb, var(--jade-glow) 50%, transparent);
  border-radius: 50%;
  object-fit: cover;
}

.participant-placeholder strong {
  margin-top: 17px;
  font-size: 22px;
}

.participant-placeholder span {
  margin-top: 5px;
  color: #b4c7c7;
  font-family: var(--font-body);
  font-size: 0.75rem;
}

.participant-label,
.hand-badge {
  position: absolute;
  top: 18px;
  left: 18px;
  border: 1px solid rgba(255, 253, 247, 0.22);
  border-radius: var(--radius-sm, 10px);
  padding: 6px 10px;
  background: rgba(11, 31, 35, 0.78);
  font-family: var(--font-body);
  font-size: 0.75rem;
  backdrop-filter: blur(8px);
}

.hand-badge {
  right: 18px;
  left: auto;
  border-color: var(--amber);
  color: #f3dfb6;
}

.local-stage {
  position: absolute;
  right: 18px;
  bottom: 82px;
  width: min(27%, 260px);
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--jade-glow) 55%, transparent);
  border-radius: var(--radius-sm, 10px);
  background: var(--night);
  box-shadow: var(--shadow-md);
  aspect-ratio: 16 / 10;
}

.local-stage video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.local-placeholder img {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  object-fit: cover;
}

.local-stage > span {
  position: absolute;
  bottom: 6px;
  left: 8px;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
  background: rgba(11, 31, 35, 0.72);
  font-family: var(--font-body);
  font-size: 0.75rem;
}

.media-controls {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  justify-content: center;
  gap: 8px;
  padding: 15px;
  background: linear-gradient(transparent, rgba(3, 13, 17, 0.94));
}

.media-controls button {
  min-height: 44px;
  border: 1px solid rgba(255, 253, 247, 0.25);
  border-radius: var(--radius-sm, 10px);
  padding: 9px 13px;
  color: var(--color-surface, #fffdf7);
  background: rgba(16, 42, 47, 0.8);
  font-family: var(--font-body);
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

.media-controls button:hover:not(:disabled),
.media-controls button.active {
  border-color: var(--jade-glow);
  color: var(--night-deep);
  background: var(--jade-glow);
}

.media-controls button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.chat-panel {
  display: grid;
  min-width: 0;
  min-height: 0;
  grid-template-rows: auto 1fr auto;
  border: 1px solid rgba(255, 253, 247, 0.14);
  border-radius: var(--radius-md, 16px);
  overflow: hidden;
  font-family: var(--font-body);
  background: rgba(16, 42, 47, 0.72);
}

.side-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid rgba(255, 253, 247, 0.12);
  padding: 12px 14px;
}

.side-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.side-tabs button,
.export-btn {
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid rgba(255, 253, 247, 0.2);
  border-radius: var(--radius-sm, 10px);
  color: #d6e4e2;
  background: transparent;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.side-tabs button.active {
  border-color: var(--jade-glow);
  color: var(--night-deep);
  background: var(--jade-glow);
}

.export-btn {
  color: #f3dfb6;
  border-color: color-mix(in srgb, var(--amber) 45%, transparent);
}

.message-list {
  max-height: calc(100vh - 300px);
  overflow-y: auto;
  padding: 18px;
}

.message-list :deep(.el-empty__description p) {
  color: #d6e4e2;
}

.load-earlier-btn {
  display: block;
  width: 100%;
  min-height: 44px;
  margin-bottom: 14px;
  border: 1px dashed color-mix(in srgb, var(--jade-glow) 45%, transparent);
  border-radius: var(--radius-sm, 10px);
  padding: 8px 12px;
  color: var(--jade-glow);
  background: rgba(136, 203, 185, 0.08);
  font: inherit;
  font-size: 0.75rem;
  cursor: pointer;
}

.load-earlier-btn:disabled {
  cursor: wait;
  opacity: 0.6;
}

.message-list article {
  margin-bottom: 17px;
}

.message-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #a9c0bf;
  font-size: 0.75rem;
}

.message-list article.mine .message-meta strong {
  color: var(--jade-glow);
}

.message-list p {
  margin: 6px 0 0;
  border-left: 2px solid rgba(255, 253, 247, 0.22);
  padding-left: 10px;
  color: #e6f0ee;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.message-list article.mine p {
  border-color: var(--jade-glow);
}

.chat-composer {
  display: grid;
  gap: 9px;
  border-top: 1px solid rgba(255, 253, 247, 0.12);
  padding: 12px;
}

.chat-composer :deep(.el-textarea__inner),
.notes-workspace :deep(.el-textarea__inner) {
  color: var(--color-surface, #fffdf7);
  background: rgba(255, 253, 247, 0.06);
  box-shadow: 0 0 0 1px rgba(255, 253, 247, 0.18) inset;
}

.chat-composer :deep(.el-textarea__inner:hover),
.notes-workspace :deep(.el-textarea__inner:hover) {
  box-shadow: 0 0 0 1px rgba(136, 203, 185, 0.45) inset;
}

.chat-composer :deep(.el-textarea__inner:focus),
.notes-workspace :deep(.el-textarea__inner:focus) {
  background: rgba(255, 253, 247, 0.1);
  box-shadow:
    0 0 0 1.5px var(--jade-glow) inset,
    0 0 0 3px rgba(136, 203, 185, 0.18);
}

.chat-composer :deep(.el-textarea__inner::placeholder),
.notes-workspace :deep(.el-textarea__inner::placeholder) {
  color: rgba(255, 253, 248, 0.62);
}

.chat-composer :deep(.el-input__count),
.notes-workspace :deep(.el-input__count) {
  background: transparent;
  color: rgba(255, 253, 248, 0.72);
}

.chat-composer :deep(.el-button--primary),
.notes-actions :deep(.el-button--primary) {
  min-height: 44px;
  border-color: var(--jade-glow);
  background: var(--jade-glow);
  color: var(--night-deep);
  font-weight: 700;
}

.chat-composer :deep(.el-button--primary.is-disabled),
.chat-composer :deep(.el-button--primary.is-disabled:hover),
.notes-actions :deep(.el-button--primary.is-disabled),
.notes-actions :deep(.el-button--primary.is-disabled:hover) {
  opacity: 0.75;
  border-color: rgba(136, 203, 185, 0.36);
  background: rgba(36, 94, 83, 0.65);
  color: rgba(255, 253, 248, 0.88);
}

.notes-workspace {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
}

.notes-head span {
  color: #f3dfb6;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.notes-head h2 {
  margin: 4px 0;
  font-family: var(--font-display);
  font-size: 1.2rem;
}

.notes-head small {
  color: #b4c7c7;
  font-size: 0.75rem;
}

.notes-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.notes-actions :deep(.el-button) {
  min-height: 44px;
}

.page-state {
  padding: 60px;
}

@keyframes blink {
  to {
    opacity: 0.3;
  }
}

@media (max-width: 900px) {
  .classroom-header {
    grid-template-columns: 1fr auto;
  }

  .connection-pill {
    display: none;
  }

  .classroom-grid {
    grid-template-columns: 1fr;
  }

  .chat-panel {
    min-height: 560px;
  }

  .message-list {
    max-height: 430px;
  }
}

@media (max-width: 768px) {
  .video-workspace {
    display: grid;
    grid-template-rows: auto auto auto;
    gap: 12px;
    min-height: 0;
    padding: 12px;
  }

  .remote-stage {
    min-height: 240px;
    height: auto;
    aspect-ratio: 16 / 10;
    border-radius: var(--radius-sm);
    overflow: hidden;
  }

  .local-stage {
    position: relative;
    right: auto;
    bottom: auto;
    width: 100%;
    max-height: 190px;
    aspect-ratio: 16 / 9;
    box-shadow: var(--shadow-sm);
  }

  .media-controls {
    position: static;
    flex-wrap: wrap;
    justify-content: stretch;
    padding: 4px 0 0;
    background: transparent;
  }

  .media-controls button {
    flex: 1 1 calc(50% - 4px);
  }
}

@media (max-width: 620px) {
  .classroom-header {
    grid-template-columns: 1fr;
  }

  .header-actions {
    justify-self: start;
  }

  .connection-alert {
    align-items: flex-start;
    grid-template-columns: auto 1fr;
  }

  .connection-alert button,
  .closed-actions {
    grid-column: 1 / -1;
    width: 100%;
  }

  .classroom-header > div:first-child {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .connection-pill.reconnecting i,
  .connection-pill.connecting i {
    animation: none;
  }
}
</style>
