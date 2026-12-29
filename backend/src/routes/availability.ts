import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import type { Prisma } from '../generated/prisma/client.js'
import { assertInterval, parseDate } from '../lib/dates.js'
import { toRoomDto } from '../lib/mappers.js'
import {
  AvailabilityBodySchema,
  AvailabilityResponseSchema,
  problemResponse,
} from '../types.js'

export const availabilityRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.post(
    '/availability/check',
    {
      schema: {
        operationId: 'checkAvailability',
        tags: ['Bookings'],
        summary: 'Подобрать свободные аудитории на интервал',
        description:
          'Возвращает аудитории не на обслуживании, подходящие по вместимости и оборудованию, без пересечений с активными бронями.',
        body: AvailabilityBodySchema,
        response: {
          200: {
            description: 'Свободные аудитории',
            content: { 'application/json': { schema: AvailabilityResponseSchema } },
          },
          400: problemResponse('Ошибка валидации'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request) => {
      const input = request.body
      const startsAt = parseDate(input.startsAt, 'startsAt')
      const endsAt = parseDate(input.endsAt, 'endsAt')
      assertInterval(startsAt, endsAt)

      const where: Prisma.RoomWhereInput = {
        status: { not: 'maintenance' },
        bookings: {
          none: {
            status: 'active',
            startsAt: { lt: endsAt },
            endsAt: { gt: startsAt },
          },
        },
      }
      if (input.capacityMin !== undefined) {
        where.capacity = { gte: input.capacityMin }
      }
      if (input.equipment?.length) {
        where.equipment = { hasEvery: input.equipment }
      }

      const rooms = await app.prisma.room.findMany({
        where,
        orderBy: { capacity: 'asc' },
      })

      return { items: rooms.map(toRoomDto) }
    },
  )
}
