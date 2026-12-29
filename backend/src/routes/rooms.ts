import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import type { Prisma } from '../generated/prisma/client.js'
import { AppError } from '../lib/errors.js'
import { toRoomDto } from '../lib/mappers.js'
import {
  RoomCreateSchema,
  RoomParamsSchema,
  RoomSchema,
  RoomUpdateSchema,
  RoomsQuerySchema,
  RoomsResponseSchema,
  problemResponse,
} from '../types.js'

export const roomRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get(
    '/rooms',
    {
      schema: {
        operationId: 'listRooms',
        tags: ['Catalog'],
        summary: 'Каталог аудиторий с поиском, фильтрами и пагинацией',
        querystring: RoomsQuerySchema,
        response: {
          200: {
            description: 'Страница каталога',
            content: { 'application/json': { schema: RoomsResponseSchema } },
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
        status,
        capacity_min,
        equipment,
      } = request.query

      const where: Prisma.RoomWhereInput = {}

      const search = q?.trim()
      if (search) {
        where.OR = [
          { code: { contains: search, mode: 'insensitive' } },
          { name: { contains: search, mode: 'insensitive' } },
          { note: { contains: search, mode: 'insensitive' } },
        ]
      }
      if (status) where.status = status
      if (typeof capacity_min === 'number') {
        where.capacity = { gte: capacity_min }
      }

      const equipmentList = equipment
        ? [...new Set(equipment.split(',').map((item) => item.trim()).filter(Boolean))]
        : []
      if (equipmentList.length) {
        where.equipment = { hasEvery: equipmentList }
      }

      const [total, items] = await Promise.all([
        app.prisma.room.count({ where }),
        app.prisma.room.findMany({
          where,
          orderBy: { code: 'asc' },
          skip: (page - 1) * page_size,
          take: page_size,
        }),
      ])

      return {
        items: items.map(toRoomDto),
        page,
        page_size,
        total,
      }
    },
  )

  app.get(
    '/rooms/:id',
    {
      schema: {
        operationId: 'getRoomById',
        tags: ['Catalog'],
        summary: 'Аудитория по ID',
        params: RoomParamsSchema,
        response: {
          200: {
            description: 'Аудитория',
            content: { 'application/json': { schema: RoomSchema } },
          },
          404: problemResponse('Аудитория не найдена'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request) => {
      const room = await app.prisma.room.findUnique({ where: { id: request.params.id } })
      if (!room) {
        throw new AppError(404, 'Аудитория не найдена', 'ROOM_NOT_FOUND')
      }
      return toRoomDto(room)
    },
  )

  app.post(
    '/rooms',
    {
      schema: {
        operationId: 'createRoom',
        tags: ['Catalog'],
        summary: 'Создать аудиторию',
        body: RoomCreateSchema,
        response: {
          201: {
            description: 'Аудитория создана',
            content: { 'application/json': { schema: RoomSchema } },
          },
          400: problemResponse('Ошибка валидации'),
          409: problemResponse('Аудитория с таким номером уже существует'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request, reply) => {
      const input = request.body
      const code = input.code.trim()
      const name = input.name.trim()
      if (!code) throw new AppError(400, 'Номер аудитории не может быть пустым', 'VALIDATION_ERROR')
      if (!name) throw new AppError(400, 'Название аудитории не может быть пустым', 'VALIDATION_ERROR')

      const existing = await app.prisma.room.findUnique({ where: { code } })
      if (existing) {
        throw new AppError(409, `Аудитория с номером ${code} уже существует`, 'ROOM_CODE_EXISTS')
      }

      const room = await app.prisma.room.create({
        data: {
          code,
          name,
          capacity: input.capacity,
          equipment: input.equipment ?? [],
          status: input.status ?? 'available',
          note: input.note?.trim() || null,
        },
      })

      return reply.code(201).send(toRoomDto(room))
    },
  )

  app.patch(
    '/rooms/:id',
    {
      schema: {
        operationId: 'updateRoom',
        tags: ['Catalog'],
        summary: 'Частично обновить аудиторию',
        params: RoomParamsSchema,
        body: RoomUpdateSchema,
        response: {
          200: {
            description: 'Обновлённая аудитория',
            content: { 'application/json': { schema: RoomSchema } },
          },
          400: problemResponse('Ошибка валидации'),
          404: problemResponse('Аудитория не найдена'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request) => {
      const { id } = request.params
      const input = request.body

      const room = await app.prisma.room.findUnique({ where: { id } })
      if (!room) {
        throw new AppError(404, 'Аудитория не найдена', 'ROOM_NOT_FOUND')
      }

      const data: Prisma.RoomUpdateInput = {}
      if (input.name !== undefined) {
        const name = input.name.trim()
        if (!name) {
          throw new AppError(400, 'Название аудитории не может быть пустым', 'VALIDATION_ERROR')
        }
        data.name = name
      }
      if (input.capacity !== undefined) data.capacity = input.capacity
      if (input.equipment !== undefined) data.equipment = input.equipment
      if (input.status !== undefined) data.status = input.status
      if (input.note !== undefined) data.note = input.note.trim() || null

      const updated = await app.prisma.room.update({ where: { id }, data })
      return toRoomDto(updated)
    },
  )

  app.delete(
    '/rooms/:id',
    {
      schema: {
        operationId: 'deleteRoom',
        tags: ['Catalog'],
        summary: 'Удалить аудиторию',
        params: RoomParamsSchema,
        response: {
          204: { description: 'Аудитория удалена' },
          404: problemResponse('Аудитория не найдена'),
          409: problemResponse('У аудитории есть бронирования'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const room = await app.prisma.room.findUnique({ where: { id } })
      if (!room) {
        throw new AppError(404, 'Аудитория не найдена', 'ROOM_NOT_FOUND')
      }

      const bookingsCount = await app.prisma.booking.count({ where: { roomId: id } })
      if (bookingsCount > 0) {
        throw new AppError(
          409,
          'Нельзя удалить аудиторию, у которой есть бронирования',
          'ROOM_HAS_BOOKINGS',
        )
      }

      await app.prisma.room.delete({ where: { id } })
      return reply.code(204).send()
    },
  )
}
