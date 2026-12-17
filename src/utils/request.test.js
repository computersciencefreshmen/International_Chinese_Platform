import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { elMessageErrorMock } = vi.hoisted(() => ({
  elMessageErrorMock: vi.fn()
}))

vi.mock('element-plus/es/components/message/index', () => ({
  ElMessage: {
    error: elMessageErrorMock
  }
}))

import request, { extractApiError, extractErrorMessage } from './request'

describe('request utility', () => {
  const originalAdapter = request.defaults.adapter

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    request.defaults.adapter = originalAdapter
  })

  it('extracts error messages cleanly with fallback', () => {
    expect(
      extractErrorMessage({
        response: { data: { msg: '  课程不存在  ' } },
        message: 'Request failed'
      })
    ).toBe('课程不存在')

    expect(
      extractErrorMessage({
        data: { msg: '服务器忙' }
      })
    ).toBe('服务器忙')

    expect(
      extractErrorMessage({
        message: 'Network Error'
      })
    ).toBe('Network Error')

    expect(extractErrorMessage({ message: '   ' }, 'Custom fallback')).toBe(
      'Custom fallback'
    )
  })

  it('does not emit auth:unauthorized for public directory GET 401 responses', async () => {
    const unauthorizedEvents = []
    const onUnauthorized = (event) => unauthorizedEvents.push(event.detail)
    window.addEventListener('auth:unauthorized', onUnauthorized)

    request.defaults.adapter = async (config) => {
      const error = new Error('Unauthorized')
      error.config = config
      error.response = {
        status: 401,
        data: { code: 401, msg: '请先登录' }
      }
      throw error
    }

    try {
      await expect(request.get('/courses')).rejects.toBeTruthy()
      await expect(
        request.get('/courses/00000000-0000-4000-8000-000000000101')
      ).rejects.toBeTruthy()
      await expect(request.get('/teachers')).rejects.toBeTruthy()
      await expect(
        request.get('/teachers/00000000-0000-4000-8000-000000000002')
      ).rejects.toBeTruthy()
      await expect(
        request.get('/courses', { params: { status: 'published' } })
      ).rejects.toBeTruthy()
      await expect(request.get('/auth/session')).rejects.toBeTruthy()

      expect(unauthorizedEvents).toEqual([])
      expect(elMessageErrorMock).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener('auth:unauthorized', onUnauthorized)
    }
  })

  it('emits auth:unauthorized for protected routes, /courses/my, and non-published course queries on 401', async () => {
    const unauthorizedEvents = []
    const onUnauthorized = (event) => unauthorizedEvents.push(event.detail)
    window.addEventListener('auth:unauthorized', onUnauthorized)

    request.defaults.adapter = async (config) => {
      const error = new Error('Unauthorized')
      error.config = config
      error.response = {
        status: 401,
        data: { code: 401, msg: '登录状态已失效' }
      }
      throw error
    }

    try {
      await expect(request.get('/me')).rejects.toBeTruthy()
      expect(unauthorizedEvents).toEqual([
        { reason: 'expired', requestPath: '/me' }
      ])

      await new Promise((resolve) => setTimeout(resolve, 10))

      await expect(
        request.get('/courses', { params: { status: 'draft' } })
      ).rejects.toBeTruthy()
      expect(unauthorizedEvents).toEqual([
        { reason: 'expired', requestPath: '/me' },
        { reason: 'expired', requestPath: '/courses' }
      ])

      await new Promise((resolve) => setTimeout(resolve, 10))

      await expect(request.get('/courses/my')).rejects.toBeTruthy()
      expect(unauthorizedEvents).toEqual([
        { reason: 'expired', requestPath: '/me' },
        { reason: 'expired', requestPath: '/courses' },
        { reason: 'expired', requestPath: '/courses/my' }
      ])
    } finally {
      window.removeEventListener('auth:unauthorized', onUnauthorized)
    }
  })

  it('surfaces network errors, 429, and 5xx failures while suppressing handled 4xx global toasts', async () => {
    const networkEvents = []
    const onNetworkError = (event) => networkEvents.push(event.detail)
    window.addEventListener('network:unavailable', onNetworkError)

    request.defaults.adapter = async (config) => {
      if (config.url === '/offline') {
        const err = new Error('Network Error')
        err.config = config
        throw err
      }
      if (config.url === '/conflict') {
        const err = new Error('Conflict')
        err.config = config
        err.response = {
          status: 409,
          data: { code: 409, msg: '预约时间冲突' }
        }
        throw err
      }
      if (config.url === '/rate-limit') {
        const err = new Error('Too Many Requests')
        err.config = config
        err.response = { status: 429, data: { code: 429, msg: '请求过多' } }
        throw err
      }
      const err = new Error('Server Error')
      err.config = config
      err.response = { status: 500, data: { code: 500, msg: 'Internal error' } }
      throw err
    }

    try {
      await expect(request.get('/offline')).rejects.toMatchObject({
        isNetworkError: true,
        messageShown: true
      })
      expect(networkEvents).toEqual([{ requestPath: '/offline' }])

      for (const status of [400, 403, 404, 409, 422]) {
        request.defaults.adapter = async (config) => {
          const err = new Error('Client Error')
          err.config = config
          err.response = {
            status,
            data: { code: status, msg: '预约时间冲突' }
          }
          throw err
        }
        const caught = await request.get('/conflict').catch((err) => err)
        expect(caught.response.status).toBe(status)
        expect(caught.messageShown).toBeUndefined()
      }
      expect(elMessageErrorMock).toHaveBeenCalledTimes(1)

      request.defaults.adapter = async (config) => {
        if (config.url === '/rate-limit') {
          const err = new Error('Too Many Requests')
          err.config = config
          err.response = { status: 429, data: { code: 429, msg: '请求过多' } }
          throw err
        }
        const err = new Error('Server Error')
        err.config = config
        err.response = {
          status: 500,
          data: { code: 500, msg: 'Internal error' }
        }
        throw err
      }

      await expect(
        request.get('/appointments', { suppressGlobalError: true })
      ).rejects.toBeTruthy()
      expect(elMessageErrorMock).toHaveBeenCalledTimes(1)

      await expect(request.get('/rate-limit')).rejects.toMatchObject({
        messageShown: true
      })

      await expect(request.get('/appointments')).rejects.toMatchObject({
        messageShown: true
      })
      await vi.waitFor(() => {
        expect(elMessageErrorMock).toHaveBeenCalledTimes(3)
      })

      expect(
        extractApiError({
          response: { status: 409, data: { msg: '预约时间冲突' } }
        })
      ).toContain('conflicts')
    } finally {
      window.removeEventListener('network:unavailable', onNetworkError)
    }
  })
})
