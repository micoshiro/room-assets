import { STATUS_CODES } from 'node:http'
import Fastify, { type FastifyError } from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import swagger from '@fastify/swagger'
import scalar from '@scalar/fastify-api-reference'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import { AppError, ValidationProblem } from './lib/errors.js'
import prismaPlugin from './plugins/prisma.js'
import { authRoutes } from './routes/auth.js'
import { availabilityRoutes } from './routes/availability.js'
import { bookingRoutes } from './routes/bookings.js'
import { roomRoutes } from './routes/rooms.js'
import { systemRoutes } from './routes/system.js'
import type { ProblemDetailsDto } from './types.js'
import type { PrismaClient } from './generated/prisma/client.js'

export interface BuildAppOptions {

  prisma?: PrismaClient
  logger?: boolean
}

function allowedOrigins(): Array<string | RegExp> {
  const fromEnv = (process.env.FRONTEND_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  return [
    /^http:\/\/localhost:\d+$/,
    /^http:\/\/127\.0\.0\.1:\d+$/,
    /^https:\/\/[a-z0-9-]+\.github\.io$/,
    ...fromEnv,
  ]
}

export async function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: options.logger ?? true,
    trustProxy: true,
    schemaErrorFormatter(errors, dataVar) {
      const message =
        errors.map((error) => error.message).filter(Boolean).join('; ') || 'Validation failed'
      return new ValidationProblem(message, errors, dataVar)
    },
  }).withTypeProvider<TypeBoxTypeProvider>()

  await app.register(helmet, {

    contentSecurityPolicy: false,
  })

  await app.register(cors, {
    origin: allowedOrigins(),
    credentials: false,
  })

  await app.register(rateLimit, {
    max: process.env.NODE_ENV === 'test' ? 10_000 : 100,
    timeWindow: '1 minute',
    enableDraftSpec: true,
    addHeaders: {
      'x-ratelimit-limit': true,
      'x-ratelimit-remaining': true,
      'x-ratelimit-reset': true,
      'retry-after': true,
    },
    errorResponseBuilder(request, context) {
      return {
        type: 'about:blank',
        title: 'Too Many Requests',
        status: 429,
        detail: `Rate limit exceeded. Retry in ${Math.ceil(context.ttl / 1000)} seconds.`,
        instance: request.url,
      } satisfies ProblemDetailsDto
    },
  })

  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Room & Assets API',
        version: '1.0.0',
        description:
          'REST API для каталога аудиторий и управления бронированиями. Ошибки — RFC 9457 Problem Details.',
      },
      servers: [{ url: '/', description: 'Текущий хост' }],
      tags: [
        { name: 'System', description: 'Служебные эндпоинты' },
        { name: 'Auth', description: 'Регистрация и вход' },
        { name: 'Users', description: 'Пользователи' },
        { name: 'Catalog', description: 'Аудитории и оборудование' },
        { name: 'Bookings', description: 'Бронирования и проверка доступности' },
      ],
    },
  })

  await app.register(prismaPlugin, { prisma: options.prisma })

  app.setErrorHandler((error, request, reply) => {
    const fastifyError = error as FastifyError
    let status = typeof fastifyError.statusCode === 'number' ? fastifyError.statusCode : 500
    let detail = status >= 500 ? 'Unexpected server error' : fastifyError.message
    const extra: Record<string, unknown> = {}

    if (error instanceof ValidationProblem) {
      extra.errors = error.validation.map((item) => item.message ?? 'Validation error')
    }
    if (error instanceof AppError) {
      if (error.extra) Object.assign(extra, error.extra)
      status = error.statusCode
      detail = error.message
    }

    const prismaCode = fastifyError.code
    if (prismaCode === 'P2002') {
      status = 409
      detail = 'Запись с такими уникальными данными уже существует'
    } else if (prismaCode === 'P2025') {
      status = 404
      detail = 'Ресурс не найден'
    } else if (prismaCode === 'P2003') {
      status = 409
      detail = 'Операция нарушает связанные данные'
    } else if (prismaCode === 'P2034') {
      status = 409
      detail = 'Конкурентное изменение данных. Повторите попытку.'
    }

    if (status >= 500) {
      request.log.error({ err: error }, 'Request failed')
    }

    const problem: ProblemDetailsDto = {
      type: 'about:blank',
      title: STATUS_CODES[status] ?? 'Error',
      status,
      detail,
      instance: request.url,
      ...extra,
    }

    void reply.code(status).type('application/problem+json').send(problem)
  })

  app.setNotFoundHandler((request, reply) => {
    const problem: ProblemDetailsDto = {
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: `Route ${request.method} ${request.url} not found`,
      instance: request.url,
    }
    void reply.code(404).type('application/problem+json').send(problem)
  })

  await app.register(systemRoutes, { prefix: '/api' })
  await app.register(authRoutes, { prefix: '/api' })
  await app.register(roomRoutes, { prefix: '/api' })
  await app.register(bookingRoutes, { prefix: '/api' })
  await app.register(availabilityRoutes, { prefix: '/api' })

  app.get('/openapi.json', { schema: { hide: true } }, async (_request, reply) => {
    return reply.type('application/json').send(app.swagger())
  })

  await app.register(scalar, { routePrefix: '/docs' })

  return app
}
