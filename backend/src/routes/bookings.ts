import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import type { Prisma } from '../generated/prisma/client.js'
import { assertInterval, parseDate } from '../lib/dates.js'
import { AppError } from '../lib/errors.js'
import { bookingInclude, toBookingDto } from '../lib/mappers.js'
import {
  BookingCreateSchema,
  BookingParamsSchema,
  BookingSchema,
  BookingUpdateSchema,
  BookingsQuerySchema,
  BookingsResponseSchema,
  problemResponse,
} from '../types.js'

type ConflictRecord = {
  id: string
  title: string
  startsAt: Date
  endsAt: Date
}

function conflictsExtra(conflicts: ConflictRecord[]) {
  return {
    conflicts: conflicts.map((conflict) => ({
      id: conflict.id,
      title: conflict.title,
      startsAt: conflict.startsAt.toISOString(),
      endsAt: conflict.endsAt.toISOString(),
    })),
  }
}

export const bookingRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get(
    '/bookings',
    {
      schema: {
        operationId: 'listBookings',
        tags: ['Bookings'],
        summary: 'Список бронирований с фильтрами и пагинацией',
        querystring: BookingsQuerySchema,
        response: {
          200: {
            description: 'Страница бронирований',
            content: { 'application/json': { schema: BookingsResponseSchema } },
          },
          400: problemResponse('Некорректные параметры запроса'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request) => {
      const {
        page = 1,
        page_size = 10,
        q,
        room_id,
        status,
        date_from,
        date_to,
      } = request.query

      const where: Prisma.BookingWhereInput = {}
      const search = q?.trim()
      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { organizerName: { contains: search, mode: 'insensitive' } },
          { notes: { contains: search, mode: 'insensitive' } },
        ]
      }
      if (room_id) where.roomId = room_id
      if (status) where.status = status

      const dateFrom = date_from ? parseDate(date_from, 'date_from') : null
      const dateTo = date_to ? parseDate(date_to, 'date_to') : null
      if (dateFrom && dateTo && dateFrom.getTime() > dateTo.getTime()) {
        throw new AppError(
          400,
          'Поле date_from не может быть позже date_to',
          'VALIDATION_ERROR',
        )
      }

      const and: Prisma.BookingWhereInput[] = []
      if (dateTo) and.push({ startsAt: { lt: dateTo } })
      if (dateFrom) and.push({ endsAt: { gt: dateFrom } })
      if (and.length) where.AND = and

      const [total, items] = await Promise.all([
        app.prisma.booking.count({ where }),
        app.prisma.booking.findMany({
          where,
          include: bookingInclude,
          orderBy: { startsAt: 'asc' },
          skip: (page - 1) * page_size,
          take: page_size,
        }),
      ])

      return {
        items: items.map(toBookingDto),
        page,
        page_size,
        total,
      }
    },
  )

  app.get(
    '/bookings/:id',
    {
      schema: {
        operationId: 'getBookingById',
        tags: ['Bookings'],
        summary: 'Бронирование по ID',
        params: BookingParamsSchema,
        response: {
          200: {
            description: 'Карточка бронирования',
            content: { 'application/json': { schema: BookingSchema } },
          },
          404: problemResponse('Бронирование не найдено'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request) => {
      const booking = await app.prisma.booking.findUnique({
        where: { id: request.params.id },
        include: bookingInclude,
      })
      if (!booking) {
        throw new AppError(404, 'Бронирование не найдено', 'BOOKING_NOT_FOUND')
      }
      return toBookingDto(booking)
    },
  )

  app.post(
    '/bookings',
    {
      schema: {
        operationId: 'createBooking',
        tags: ['Bookings'],
        summary: 'Создать бронирование с проверкой пересечения интервалов',
        body: BookingCreateSchema,
        response: {
          201: {
            description: 'Бронирование создано',
            content: { 'application/json': { schema: BookingSchema } },
          },
          400: problemResponse('Ошибка валидации'),
          404: problemResponse('Аудитория не найдена'),
          409: problemResponse('Интервал пересекается с существующей бронью'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request, reply) => {
      const input = request.body
      const startsAt = parseDate(input.startsAt, 'startsAt')
      const endsAt = parseDate(input.endsAt, 'endsAt')
      assertInterval(startsAt, endsAt)

      const booking = await app.prisma.$transaction(
        async (tx) => {
          const room = await tx.room.findUnique({ where: { id: input.roomId } })
          if (!room) {
            throw new AppError(404, 'Аудитория не найдена', 'ROOM_NOT_FOUND')
          }
          if (room.status === 'maintenance') {
            throw new AppError(
              409,
              `Аудитория ${room.code} находится на обслуживании`,
              'ROOM_MAINTENANCE',
            )
          }

          const conflicts = await tx.booking.findMany({
            where: {
              roomId: input.roomId,
              status: 'active',
              startsAt: { lt: endsAt },
              endsAt: { gt: startsAt },
            },
            select: { id: true, title: true, startsAt: true, endsAt: true },
            orderBy: { startsAt: 'asc' },
          })
          if (conflicts.length) {
            throw new AppError(
              409,
              'Интервал пересекается с существующей бронью',
              'BOOKING_CONFLICT',
              conflictsExtra(conflicts),
            )
          }

          return tx.booking.create({
            data: {
              title: input.title.trim(),
              roomId: input.roomId,
              startsAt,
              endsAt,
              status: 'active',
              organizerName: input.organizerName?.trim() || null,
              participantsCount: input.participantsCount ?? 1,
              notes: input.notes?.trim() || null,
            },
            include: bookingInclude,
          })
        },
        { isolationLevel: 'Serializable' },
      )

      return reply.code(201).send(toBookingDto(booking))
    },
  )

  app.patch(
    '/bookings/:id',
    {
      schema: {
        operationId: 'updateBooking',
        tags: ['Bookings'],
        summary: 'Частично обновить бронирование',
        params: BookingParamsSchema,
        body: BookingUpdateSchema,
        response: {
          200: {
            description: 'Обновлённое бронирование',
            content: { 'application/json': { schema: BookingSchema } },
          },
          400: problemResponse('Ошибка валидации'),
          404: problemResponse('Бронирование или аудитория не найдены'),
          409: problemResponse('Интервал пересекается с существующей бронью'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request) => {
      const { id } = request.params
      const input = request.body

      const updated = await app.prisma.$transaction(
        async (tx) => {
          const existing = await tx.booking.findUnique({ where: { id } })
          if (!existing) {
            throw new AppError(404, 'Бронирование не найдено', 'BOOKING_NOT_FOUND')
          }

          const startsAt =
            input.startsAt !== undefined
              ? parseDate(input.startsAt, 'startsAt')
              : existing.startsAt
          const endsAt =
            input.endsAt !== undefined ? parseDate(input.endsAt, 'endsAt') : existing.endsAt
          assertInterval(startsAt, endsAt)

          const nextRoomId = input.roomId ?? existing.roomId
          const room = await tx.room.findUnique({ where: { id: nextRoomId } })
          if (!room) {
            throw new AppError(404, 'Аудитория не найдена', 'ROOM_NOT_FOUND')
          }

          const nextStatus = input.status ?? existing.status
          if (nextStatus === 'active') {
            if (room.status === 'maintenance') {
              throw new AppError(
                409,
                `Аудитория ${room.code} находится на обслуживании`,
                'ROOM_MAINTENANCE',
              )
            }
            const conflicts = await tx.booking.findMany({
              where: {
                id: { not: id },
                roomId: nextRoomId,
                status: 'active',
                startsAt: { lt: endsAt },
                endsAt: { gt: startsAt },
              },
              select: { id: true, title: true, startsAt: true, endsAt: true },
              orderBy: { startsAt: 'asc' },
            })
            if (conflicts.length) {
              throw new AppError(
                409,
                'Интервал пересекается с существующей бронью',
                'BOOKING_CONFLICT',
                conflictsExtra(conflicts),
              )
            }
          }

          const data: Prisma.BookingUncheckedUpdateInput = {
            roomId: nextRoomId,
            startsAt,
            endsAt,
            status: nextStatus,
          }
          if (input.title !== undefined) {
            const title = input.title.trim()
            if (!title) {
              throw new AppError(400, 'Название не может быть пустым', 'VALIDATION_ERROR')
            }
            data.title = title
          }
          if (input.organizerName !== undefined) {
            data.organizerName = input.organizerName.trim() || null
          }
          if (input.participantsCount !== undefined) {
            data.participantsCount = input.participantsCount
          }
          if (input.notes !== undefined) {
            data.notes = input.notes.trim() || null
          }

          return tx.booking.update({
            where: { id },
            data,
            include: bookingInclude,
          })
        },
        { isolationLevel: 'Serializable' },
      )

      return toBookingDto(updated)
    },
  )

  app.delete(
    '/bookings/:id',
    {
      schema: {
        operationId: 'deleteBooking',
        tags: ['Bookings'],
        summary: 'Удалить бронирование',
        params: BookingParamsSchema,
        response: {
          204: { description: 'Бронирование удалено' },
          404: problemResponse('Бронирование не найдено'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const existing = await app.prisma.booking.findUnique({ where: { id } })
      if (!existing) {
        throw new AppError(404, 'Бронирование не найдено', 'BOOKING_NOT_FOUND')
      }
      await app.prisma.booking.delete({ where: { id } })
      return reply.code(204).send()
    },
  )
}
