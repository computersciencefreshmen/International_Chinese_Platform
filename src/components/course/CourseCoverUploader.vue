<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { deleteFile, uploadFile } from '@/api/platform'

const MAX_COVER_BYTES = 8 * 1024 * 1024
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const props = defineProps({
  initialFileId: { type: String, default: '' },
  initialUrl: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['cover-change', 'restore', 'state'])
const { t } = useI18n()
const inputRef = ref(null)
const baselineFileId = ref(props.initialFileId || '')
const baselineUrl = ref(props.initialUrl || '')
const selectedFile = ref(null)
const selectedPreviewUrl = ref('')
const pendingUpload = ref(null)
const phase = ref('idle')
const progress = ref(0)
const errorKey = ref('')
const removed = ref(false)
const isDragging = ref(false)
const isUnmounted = ref(false)

const isUploading = computed(() => phase.value === 'uploading')
const displayUrl = computed(() => {
  if (removed.value) return ''
  return selectedPreviewUrl.value || baselineUrl.value
})
const hasCover = computed(() => Boolean(displayUrl.value))
const hasBaseline = computed(() =>
  Boolean(baselineFileId.value || baselineUrl.value)
)
const selectionLabel = computed(() =>
  hasCover.value
    ? t('courseCover.uploader.replace')
    : t('courseCover.uploader.choose')
)

const revokeSelectedPreview = () => {
  if (!selectedPreviewUrl.value) return
  URL.revokeObjectURL(selectedPreviewUrl.value)
  selectedPreviewUrl.value = ''
}

const resetInput = () => {
  if (inputRef.value) inputRef.value.value = ''
}

const deletePendingUpload = async () => {
  const fileId = pendingUpload.value?.id
  pendingUpload.value = null
  if (!fileId) return
  await deleteFile(fileId).catch(() => {})
}

const resetSelection = () => {
  selectedFile.value = null
  revokeSelectedPreview()
  resetInput()
  progress.value = 0
  errorKey.value = ''
  phase.value = 'idle'
}

const validateFile = (file) => {
  if (!ACCEPTED_TYPES.has(file?.type)) return 'type'
  if (file.size > MAX_COVER_BYTES) return 'size'
  return ''
}

const runUpload = async () => {
  const file = selectedFile.value
  if (!file || props.disabled) return
  phase.value = 'uploading'
  emit('state', 'uploading')
  progress.value = 0
  errorKey.value = ''

  try {
    const uploaded = await uploadFile(file, 'course_cover', (event) => {
      const total = Number(event.total || file.size)
      progress.value = total
        ? Math.min(100, Math.round((Number(event.loaded || 0) / total) * 100))
        : 0
    })
    if (isUnmounted.value) {
      await deleteFile(uploaded.id).catch(() => {})
      return
    }

    pendingUpload.value = uploaded
    progress.value = 100
    phase.value = 'ready'
    emit('state', 'ready')
    emit('cover-change', uploaded)
  } catch {
    phase.value = 'error'
    errorKey.value = 'upload'
    emit('state', 'error')
  }
}

const selectFile = async (file) => {
  if (!file || props.disabled || isUploading.value) return
  const validationError = validateFile(file)
  if (validationError) {
    errorKey.value = validationError
    phase.value = 'error'
    emit('state', 'idle')
    resetInput()
    return
  }

  await deletePendingUpload()
  resetSelection()
  removed.value = false
  selectedFile.value = file
  selectedPreviewUrl.value = URL.createObjectURL(file)
  await runUpload()
}

const handleInput = (event) => selectFile(event.target.files?.[0])
const handleDrop = (event) => {
  isDragging.value = false
  void selectFile(event.dataTransfer?.files?.[0])
}
const retryUpload = () => {
  if (!selectedFile.value || isUploading.value) return
  void runUpload()
}
const removeCover = async () => {
  if (props.disabled || isUploading.value) return
  await deletePendingUpload()
  resetSelection()
  removed.value = true
  emit('state', 'idle')
  emit('cover-change', null)
}
const restoreCover = async () => {
  if (props.disabled || isUploading.value) return
  await deletePendingUpload()
  resetSelection()
  removed.value = false
  emit('state', 'idle')
  emit('restore', {
    id: baselineFileId.value || null,
    url: baselineUrl.value || null
  })
}
const discardPending = async () => {
  await deletePendingUpload()
  resetSelection()
  removed.value = false
  emit('state', 'idle')
}
const markAttached = (file = pendingUpload.value) => {
  if (file?.id) {
    baselineFileId.value = file.id
    baselineUrl.value = file.url || `/api/v1/files/${file.id}/content`
  } else if (removed.value) {
    baselineFileId.value = ''
    baselineUrl.value = ''
  }
  pendingUpload.value = null
  resetSelection()
  removed.value = false
  emit('state', 'idle')
}

watch(
  () => [props.initialFileId, props.initialUrl],
  ([fileId, url]) => {
    if (pendingUpload.value || selectedFile.value || removed.value) return
    baselineFileId.value = fileId || ''
    baselineUrl.value = url || ''
  }
)

onUnmounted(() => {
  isUnmounted.value = true
  revokeSelectedPreview()
  if (pendingUpload.value?.id)
    void deleteFile(pendingUpload.value.id).catch(() => {})
})

defineExpose({ discardPending, markAttached })
</script>

<template>
  <section
    class="cover-uploader"
    :class="{ 'is-dragging': isDragging, 'is-disabled': disabled }"
    aria-labelledby="course-cover-label"
  >
    <div class="cover-uploader__heading">
      <div>
        <h3 id="course-cover-label">{{ t('courseCover.uploader.label') }}</h3>
        <p>{{ t('courseCover.uploader.hint') }}</p>
      </div>
      <span class="cover-uploader__seal" aria-hidden="true">
        {{ t('courseCover.uploader.sealMark') }}
      </span>
    </div>

    <div class="cover-uploader__preview">
      <img
        v-if="displayUrl"
        :src="displayUrl"
        :alt="
          selectedPreviewUrl
            ? t('courseCover.uploader.preview')
            : t('courseCover.uploader.current')
        "
      />
      <div v-else class="cover-uploader__empty" aria-hidden="true">
        <span>{{ t('courseCover.uploader.placeholderMark') }}</span>
        <small>{{ t('courseCover.uploader.placeholderCaption') }}</small>
      </div>
      <div
        v-if="isUploading"
        class="cover-uploader__progress"
        role="status"
        aria-live="polite"
      >
        <span>{{ t('courseCover.uploader.uploading', { progress }) }}</span>
        <progress :value="progress" max="100">{{ progress }}%</progress>
      </div>
    </div>

    <div
      class="cover-uploader__dropzone"
      @dragenter.prevent="isDragging = true"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
    >
      <p>{{ t('courseCover.uploader.drop') }}</p>
      <span>{{ t('courseCover.uploader.or') }}</span>
      <label
        class="cover-uploader__choose"
        :class="{ 'is-disabled': disabled || isUploading }"
      >
        {{ selectionLabel }}
        <input
          ref="inputRef"
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          :disabled="disabled || isUploading"
          @change="handleInput"
        />
      </label>
    </div>

    <p v-if="errorKey" class="cover-uploader__message is-error" role="alert">
      {{ t(`courseCover.uploader.errors.${errorKey}`) }}
    </p>
    <p
      v-else-if="phase === 'ready'"
      class="cover-uploader__message is-ready"
      role="status"
      aria-live="polite"
    >
      {{ t('courseCover.uploader.uploaded') }}
    </p>

    <div class="cover-uploader__actions">
      <button
        v-if="phase === 'error' && selectedFile"
        data-testid="cover-retry"
        type="button"
        class="cover-action is-primary"
        :disabled="disabled || isUploading"
        @click="retryUpload"
      >
        {{ t('courseCover.uploader.retry') }}
      </button>
      <button
        v-if="hasCover"
        data-testid="cover-remove"
        type="button"
        class="cover-action"
        :disabled="disabled || isUploading"
        @click="removeCover"
      >
        {{ t('courseCover.uploader.remove') }}
      </button>
      <button
        v-if="removed && hasBaseline"
        data-testid="cover-restore"
        type="button"
        class="cover-action"
        :disabled="disabled || isUploading"
        @click="restoreCover"
      >
        {{ t('courseCover.uploader.restore') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.cover-uploader {
  --cover-ink: var(--color-ink, #102a2f);
  --cover-jade: var(--color-jade, #2b665a);
  --cover-cinnabar: var(--color-cinnabar, #b64738);
  --cover-paper: var(--color-paper-soft, var(--color-surface, #fffdf7));
  display: grid;
  gap: 16px;
  color: var(--cover-ink);
  font-family: var(--font-body);
}
.cover-uploader__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}
.cover-uploader__heading h3,
.cover-uploader__heading p {
  margin: 0;
}
.cover-uploader__heading h3 {
  font-family: var(--font-display);
  font-size: 1.08rem;
}
.cover-uploader__heading p {
  margin-top: 5px;
  color: var(--color-muted, #53696b);
  font-size: 0.82rem;
  line-height: 1.55;
}
.cover-uploader__seal {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  border: 1px solid color-mix(in srgb, var(--cover-cinnabar) 50%, transparent);
  color: var(--cover-cinnabar);
  place-items: center;
  font-family: var(--font-display);
  font-size: 1.2rem;
  transform: rotate(2deg);
}
.cover-uploader__preview {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 1px solid var(--color-line, rgba(16, 42, 47, 0.14));
  border-radius: var(--radius-md, 16px);
  background: var(--color-paper, #f5f1e8);
}
.cover-uploader__preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cover-uploader__empty {
  display: grid;
  height: 100%;
  place-content: center;
  text-align: center;
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--cover-paper) 90%, transparent),
      transparent 60%
    ),
    repeating-linear-gradient(
      90deg,
      transparent 0 31px,
      var(--color-line, rgba(16, 42, 47, 0.08)) 31px 32px
    ),
    var(--color-success-soft, #e4f0ea);
}
.cover-uploader__empty span {
  color: var(--cover-jade);
  font-family: var(--font-display);
  font-size: clamp(3rem, 12vw, 5.5rem);
  line-height: 1;
}
.cover-uploader__empty small {
  margin-top: 12px;
  color: var(--color-muted, #53696b);
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.14em;
}
.cover-uploader__progress {
  position: absolute;
  right: 14px;
  bottom: 14px;
  left: 14px;
  display: grid;
  gap: 8px;
  padding: 12px 14px;
  border-radius: var(--radius-sm, 10px);
  color: var(--cover-paper);
  background: color-mix(in srgb, var(--cover-ink) 92%, transparent);
  backdrop-filter: blur(8px);
  font-size: 0.78rem;
}
.cover-uploader__progress progress {
  width: 100%;
  height: 5px;
  accent-color: var(--color-gold, #b88a3b);
}
.cover-uploader__dropzone {
  display: flex;
  min-height: 112px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 18px;
  border: 1px dashed color-mix(in srgb, var(--cover-jade) 46%, transparent);
  border-radius: var(--radius-md, 16px);
  background: color-mix(in srgb, var(--cover-paper) 80%, transparent);
  transition:
    border-color var(--transition-fast, 160ms ease),
    background var(--transition-fast, 160ms ease),
    transform var(--transition-fast, 160ms ease);
}
.cover-uploader.is-dragging .cover-uploader__dropzone {
  border-color: var(--cover-jade);
  background: var(--color-success-soft, #e4f0ea);
  transform: translateY(-2px);
}
.cover-uploader__dropzone p,
.cover-uploader__dropzone > span {
  margin: 0;
  color: var(--color-muted, #53696b);
  font-size: 0.82rem;
}
.cover-uploader__choose,
.cover-action {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  border: 1px solid var(--color-line-strong, rgba(16, 42, 47, 0.24));
  border-radius: var(--radius-pill, 999px);
  color: var(--cover-ink);
  background: var(--cover-paper);
  cursor: pointer;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 750;
}
.cover-uploader__choose {
  border-color: var(--cover-jade);
  color: var(--cover-paper);
  background: var(--cover-jade);
}
.cover-uploader__choose input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.cover-uploader__choose:focus-within,
.cover-action:focus-visible {
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 3px;
}
.cover-uploader__choose.is-disabled,
.cover-action:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.cover-uploader__message {
  margin: -4px 0 0;
  font-size: 0.82rem;
  line-height: 1.5;
}
.cover-uploader__message.is-error {
  color: var(--cover-cinnabar);
}
.cover-uploader__message.is-ready {
  color: var(--cover-jade);
}
.cover-uploader__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.cover-action.is-primary {
  border-color: var(--cover-cinnabar);
  color: var(--cover-cinnabar);
}
@media (prefers-reduced-motion: reduce) {
  .cover-uploader__dropzone {
    transition: none;
  }
}
</style>
