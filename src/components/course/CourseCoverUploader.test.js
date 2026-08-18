import { createI18n } from 'vue-i18n'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { deleteFile, uploadFile } from '@/api/platform'
import CourseCoverUploader from './CourseCoverUploader.vue'

vi.mock('@/api/platform', () => ({
  deleteFile: vi.fn(),
  uploadFile: vi.fn()
}))

const messages = {
  en: {
    courseCover: {
      uploader: {
        label: 'Course cover',
        sealMark: 'C',
        placeholderMark: 'CH',
        placeholderCaption: 'CHINESE · IN CONTEXT',
        hint: 'JPEG, PNG or WebP, up to 8 MiB.',
        drop: 'Drop an image here',
        or: 'or',
        choose: 'Choose image',
        replace: 'Replace image',
        remove: 'Remove image',
        restore: 'Keep current cover',
        retry: 'Retry upload',
        uploading: 'Uploading {progress}%',
        uploaded: 'Ready to save',
        current: 'Current course cover',
        preview: 'Selected course cover preview',
        errors: {
          type: 'Choose a JPEG, PNG or WebP image.',
          size: 'The image must be 8 MiB or smaller.',
          upload: 'The image could not be uploaded.'
        }
      }
    }
  }
}

const mountUploader = (props = {}) =>
  mount(CourseCoverUploader, {
    props,
    global: {
      plugins: [
        createI18n({
          legacy: false,
          locale: 'en',
          fallbackLocale: 'en',
          messages
        })
      ]
    }
  })

const chooseFile = async (wrapper, file) => {
  const input = wrapper.get('input[type="file"]')
  Object.defineProperty(input.element, 'files', {
    configurable: true,
    value: [file]
  })
  await input.trigger('change')
}

describe('CourseCoverUploader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:course-cover'),
      revokeObjectURL: vi.fn()
    })
  })

  it('rejects unsupported files before creating an upload intent', async () => {
    const wrapper = mountUploader()
    expect(wrapper.text()).not.toMatch(/[??]/)

    await chooseFile(
      wrapper,
      new File(['not-an-image'], 'lesson.txt', { type: 'text/plain' })
    )

    expect(uploadFile).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('JPEG')
  })

  it('uploads an accessible selection and emits the completed file', async () => {
    uploadFile.mockImplementation(async (_file, category, onProgress) => {
      onProgress({ loaded: 3, total: 4 })
      return {
        id: 'cover-1',
        url: '/api/v1/files/cover-1/content',
        category: 'course_cover'
      }
    })
    const wrapper = mountUploader()

    await chooseFile(
      wrapper,
      new File(['image'], 'lesson.webp', { type: 'image/webp' })
    )
    await flushPromises()

    expect(uploadFile).toHaveBeenCalledWith(
      expect.any(File),
      'course_cover',
      expect.any(Function)
    )
    expect(wrapper.emitted('cover-change')?.at(-1)?.[0]).toMatchObject({
      id: 'cover-1',
      url: '/api/v1/files/cover-1/content'
    })
    expect(wrapper.text()).toContain('Ready to save')
  })

  it('keeps a failed selection available for retry', async () => {
    uploadFile
      .mockRejectedValueOnce(new Error('temporary R2 failure'))
      .mockResolvedValueOnce({
        id: 'cover-retry',
        url: '/api/v1/files/cover-retry/content'
      })
    const wrapper = mountUploader()

    await chooseFile(
      wrapper,
      new File(['image'], 'lesson.png', { type: 'image/png' })
    )
    await flushPromises()

    expect(wrapper.get('[data-testid="cover-retry"]').text()).toContain('Retry')
    await wrapper.get('[data-testid="cover-retry"]').trigger('click')
    await flushPromises()

    expect(uploadFile).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('cover-change')?.at(-1)?.[0].id).toBe('cover-retry')
  })

  it('deletes an unbound uploaded object when it is removed', async () => {
    uploadFile.mockResolvedValue({
      id: 'pending-cover',
      url: '/api/v1/files/pending-cover/content'
    })
    deleteFile.mockResolvedValue({ id: 'pending-cover' })
    const wrapper = mountUploader()

    await chooseFile(
      wrapper,
      new File(['image'], 'lesson.jpg', { type: 'image/jpeg' })
    )
    await flushPromises()
    await wrapper.get('[data-testid="cover-remove"]').trigger('click')
    await flushPromises()

    expect(deleteFile).toHaveBeenCalledWith('pending-cover')
    expect(wrapper.emitted('cover-change')?.at(-1)?.[0]).toBeNull()
  })

  it('does not delete an attached cover until its parent saves the change', async () => {
    const wrapper = mountUploader({
      initialFileId: 'attached-cover',
      initialUrl: '/api/v1/files/attached-cover/content'
    })

    await wrapper.get('[data-testid="cover-remove"]').trigger('click')

    expect(deleteFile).not.toHaveBeenCalled()
    expect(wrapper.emitted('cover-change')?.at(-1)?.[0]).toBeNull()
    expect(wrapper.get('[data-testid="cover-restore"]').text()).toContain(
      'Keep current'
    )
  })

  it('rejects an otherwise valid image above the 8 MiB limit', async () => {
    const wrapper = mountUploader()
    const oversizedImage = new File(
      [new Uint8Array(8 * 1024 * 1024 + 1)],
      'oversized.webp',
      { type: 'image/webp' }
    )

    await chooseFile(wrapper, oversizedImage)

    expect(uploadFile).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('8 MiB')
  })

  it('cleans an upload that completes after the component unmounts', async () => {
    let resolveUpload
    uploadFile.mockReturnValue(
      new Promise((resolve) => {
        resolveUpload = resolve
      })
    )
    deleteFile.mockResolvedValue({ id: 'late-cover' })
    const wrapper = mountUploader()

    const selection = chooseFile(
      wrapper,
      new File(['image'], 'late.png', { type: 'image/png' })
    )
    await flushPromises()
    wrapper.unmount()
    resolveUpload({
      id: 'late-cover',
      url: '/api/v1/files/late-cover/content'
    })
    await selection
    await flushPromises()

    expect(deleteFile).toHaveBeenCalledWith('late-cover')
  })
})
