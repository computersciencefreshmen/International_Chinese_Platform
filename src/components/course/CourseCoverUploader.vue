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
        <span class="tabular-nums">{{
          t('courseCover.uploader.uploading', { progress })
        }}</span>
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
  display: grid;
  gap: var(--space-4);
  color: var(--color-ink);
  font-family: var(--font-body);
}

.cover-uploader__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.cover-uploader__heading h3,
.cover-uploader__heading p {
  margin: 0;
}

.cover-uploader__heading h3 {
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 700;
}

.cover-uploader__heading p {
  margin-top: 5px;
  color: var(--color-ink-muted);
  font-size: 0.82rem;
  line-height: 1.55;
}

.cover-uploader__seal {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  border: 1px solid rgba(179, 66, 52, 0.42);
  border-radius: var(--radius-xs);
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
  place-items: center;
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 700;
  transform: rotate(2deg);
}

.cover-uploader__preview {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
  box-shadow: var(--shadow-xs);
}

.cover-uploader__preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--transition-base);
}

.cover-uploader__empty {
  display: grid;
  height: 100%;
  place-content: center;
  text-align: center;
  background:
    linear-gradient(135deg, rgba(255, 253, 248, 0.85), transparent 60%),
    repeating-linear-gradient(
      90deg,
      transparent 0 31px,
      var(--color-line) 31px 32px
    ),
    var(--color-jade-soft);
}

.cover-uploader__empty span {
  color: var(--color-jade);
  font-family: var(--font-display);
  font-size: clamp(3rem, 12vw, 5.5rem);
  font-weight: 700;
  line-height: 1;
}

.cover-uploader__empty small {
  margin-top: 12px;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
  font-weight: 700;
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
  border: 1px solid rgba(255, 253, 248, 0.16);
  border-radius: var(--radius-sm);
  color: var(--color-surface);
  background: rgba(15, 38, 43, 0.92);
  backdrop-filter: blur(10px);
  box-shadow: var(--shadow-sm);
  font-size: 0.78rem;
  font-weight: 600;
}

.cover-uploader__progress progress {
  width: 100%;
  height: 5px;
  accent-color: var(--color-gold);
}

.cover-uploader__dropzone {
  display: flex;
  min-height: 112px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 18px;
  border: 1.5px dashed var(--color-line-jade);
  border-radius: var(--radius-md);
  background: var(--color-paper);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.cover-uploader__dropzone:hover {
  border-color: var(--color-jade);
  background: var(--color-paper-tint);
}

.cover-uploader.is-dragging .cover-uploader__dropzone {
  border-color: var(--color-jade);
  background: var(--color-jade-soft);
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
}

.cover-uploader__dropzone p,
.cover-uploader__dropzone > span {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.82rem;
}

.cover-uploader__choose,
.cover-action {
  position: relative;
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  padding: 0 18px;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  cursor: pointer;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.cover-action:hover:not(:disabled) {
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
  background: var(--color-paper-tint);
}

.cover-uploader__choose {
  border-color: var(--color-jade);
  color: var(--color-surface);
  background: var(--color-jade);
}

.cover-uploader__choose:hover:not(.is-disabled) {
  border-color: var(--color-jade-hover);
  background: var(--color-jade-hover);
  box-shadow: var(--shadow-sm);
}

.cover-uploader__choose:active:not(.is-disabled),
.cover-action:active:not(:disabled) {
  transform: scale(0.985);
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
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}

.cover-uploader__choose.is-disabled,
.cover-action:disabled {
  cursor: not-allowed;
  opacity: 0.55;
  box-shadow: none;
}

.cover-uploader__message {
  margin: -4px 0 0;
  font-size: 0.82rem;
  font-weight: 500;
  line-height: 1.5;
}

.cover-uploader__message.is-error {
  color: var(--color-cinnabar-hover);
}

.cover-uploader__message.is-ready {
  color: var(--color-jade-hover);
}

.cover-uploader__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cover-action.is-primary {
  border-color: var(--color-cinnabar);
  color: var(--color-cinnabar-hover);
  background: var(--color-danger-soft);
}

.cover-action.is-primary:hover:not(:disabled) {
  border-color: var(--color-cinnabar-hover);
  color: var(--color-surface);
  background: var(--color-cinnabar);
}

@media (prefers-reduced-motion: reduce) {
  .cover-uploader__preview img,
  .cover-uploader__dropzone,
  .cover-uploader__choose,
  .cover-action {
    transition: none;
  }
}
</style>
