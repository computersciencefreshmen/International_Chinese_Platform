import { z } from 'zod'

import {
  getDigitalHumanScenarios,
  respondAsDigitalHuman
} from '../services/digital-human-engine.js'

const respondBodySchema = z
  .object({
    scenarioId: z.string().trim().min(1).max(60).default('daily-cafe'),
    message: z.string().trim().min(1, '请输入练习内容').max(2000),
    locale: z.enum(['zh', 'en']).default('en'),
    learnerLevel: z.string().trim().max(32).default('HSK2'),
    history: z
      .array(
        z
          .object({
            speaker: z.enum(['student', 'tutor', 'system']).default('student'),
            content: z.string().trim().min(1).max(2000)
          })
          .strict()
      )
      .max(20)
      .default([])
  })
  .strict()

function responseData(reply, data, message = '操作成功', statusCode = 200) {
  return reply.code(statusCode).send({ code: 0, msg: message, data })
}

function responseError(reply, statusCode, message, data = null) {
  return reply.code(statusCode).send({ code: statusCode, msg: message, data })
}

function validationError(reply, result) {
  return responseError(reply, 400, '请求参数不正确', {
    errors: result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }))
  })
}

function unwrapBody(body) {
  if (body && typeof body === 'object' && !Array.isArray(body) && body.data) {
    return body.data
  }
  return body ?? {}
}

export async function digitalHumanRoutes(app) {
  app.get('/api/v1/digital-human/scenarios', async (_request, reply) => {
    return responseData(reply, getDigitalHumanScenarios())
  })

  app.post(
    '/api/v1/digital-human/respond',
    {
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } }
    },
    async (request, reply) => {
      const parsed = respondBodySchema.safeParse(unwrapBody(request.body))
      if (!parsed.success) {
        return validationError(reply, parsed)
      }

      try {
        const result = await respondAsDigitalHuman(parsed.data, {
          apiUrl: app.config?.aiApiUrl,
          apiKey: app.config?.aiApiKey,
          logger: app.log
        })
        return responseData(reply, result)
      } catch (error) {
        if (error?.statusCode === 400) {
          return responseError(reply, 400, '请求参数不正确', {
            errors: error.errors ?? []
          })
        }
        throw error
      }
    }
  )
}

export default digitalHumanRoutes
