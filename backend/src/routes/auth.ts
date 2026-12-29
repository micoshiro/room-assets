import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { AppError } from '../lib/errors.js'
import { toUserDto } from '../lib/mappers.js'
import { hashPassword, verifyPassword } from '../lib/password.js'
import {
  AuthLoginSchema,
  AuthRegisterSchema,
  UserSchema,
  problemResponse,
} from '../types.js'

export const authRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.post(
    '/auth/login',
    {
      schema: {
        operationId: 'login',
        tags: ['Auth'],
        summary: 'Вход по email и паролю',
        body: AuthLoginSchema,
        response: {
          200: {
            description: 'Пользователь',
            content: { 'application/json': { schema: UserSchema } },
          },
          400: problemResponse('Ошибка валидации'),
          401: problemResponse('Неверный email или пароль'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request) => {
      const email = request.body.email.trim().toLowerCase()
      const user = await app.prisma.user.findUnique({ where: { email } })

      if (!user || !verifyPassword(request.body.password, user.passwordHash)) {
        throw new AppError(401, 'Неверный email или пароль', 'INVALID_CREDENTIALS')
      }

      return toUserDto(user)
    },
  )

  app.post(
    '/auth/register',
    {
      schema: {
        operationId: 'register',
        tags: ['Auth'],
        summary: 'Регистрация аккаунта',
        body: AuthRegisterSchema,
        response: {
          201: {
            description: 'Аккаунт создан',
            content: { 'application/json': { schema: UserSchema } },
          },
          400: problemResponse('Ошибка валидации'),
          409: problemResponse('Пользователь с таким email уже существует'),
          500: problemResponse('Внутренняя ошибка'),
        },
      },
    },
    async (request, reply) => {
      const name = request.body.name.trim()
      const email = request.body.email.trim().toLowerCase()

      if (!name) {
        throw new AppError(400, 'Укажите имя', 'VALIDATION_ERROR')
      }

      const existing = await app.prisma.user.findUnique({ where: { email } })
      if (existing) {
        throw new AppError(409, 'Пользователь с таким email уже существует', 'EMAIL_TAKEN')
      }

      const user = await app.prisma.user.create({
        data: {
          name,
          email,
          passwordHash: hashPassword(request.body.password),
        },
      })

      return reply.code(201).send(toUserDto(user))
    },
  )
}
