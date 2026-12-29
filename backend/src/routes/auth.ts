import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { AppError } from '../lib/errors.js'
import { toUserDto } from '../lib/mappers.js'
import { verifyPassword } from '../lib/password.js'
import { AuthLoginSchema, UserSchema, problemResponse } from '../types.js'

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

}
