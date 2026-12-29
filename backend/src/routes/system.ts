import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { Type as T } from '@sinclair/typebox'
import { EQUIPMENT_OPTIONS } from '../lib/constants.js'
import { toUserDto } from '../lib/mappers.js'
import {
  EquipmentItemSchema,
  HealthSchema,
  UserSchema,
  problemResponse,
} from '../types.js'

export const systemRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get(
    '/health',
    {
      schema: {
        operationId: 'health',
        tags: ['System'],
        summary: 'Проверка готовности сервиса и базы данных',
        description: 'Выполняет SELECT 1 через Prisma. Возвращает 503, если база недоступна.',
        response: {
          200: {
            description: 'Сервис готов',
            content: { 'application/json': { schema: HealthSchema } },
          },
          503: problemResponse('База данных недоступна'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request, reply) => {
      try {
        await app.prisma.$queryRaw`SELECT 1`
        return { ok: true }
      } catch (error) {
        request.log.error({ err: error }, 'Database ping failed')
        return reply.code(503).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Service Unavailable',
          status: 503,
          detail: 'Database ping failed',
          instance: request.url,
        })
      }
    },
  )

  app.get(
    '/users',
    {
      schema: {
        operationId: 'listUsers',
        tags: ['Users'],
        summary: 'Список пользователей',
        response: {
          200: {
            description: 'Пользователи',
            content: { 'application/json': { schema: T.Array(UserSchema) } },
          },
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async () => {
      const users = await app.prisma.user.findMany({
        select: { id: true, email: true, name: true },
        orderBy: { email: 'asc' },
      })
      return users.map(toUserDto)
    },
  )

  app.get(
    '/equipment',
    {
      schema: {
        operationId: 'listEquipment',
        tags: ['Catalog'],
        summary: 'Справочник оборудования',
        response: {
          200: {
            description: 'Ключи и подписи оборудования',
            content: {
              'application/json': { schema: T.Array(EquipmentItemSchema) },
            },
          },
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async () => EQUIPMENT_OPTIONS,
  )
}
