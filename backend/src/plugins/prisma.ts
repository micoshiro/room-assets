import fp from 'fastify-plugin'
import { PrismaClient } from '../generated/prisma/client.js'

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient
  }
}

export interface PrismaPluginOptions {
  prisma?: PrismaClient
}

export default fp<PrismaPluginOptions>(
  async (app, options) => {
    const prisma = options.prisma ?? new PrismaClient()
    app.decorate('prisma', prisma)

    app.addHook('onClose', async (instance) => {
      await instance.prisma.$disconnect()
    })
  },
  { name: 'prisma' },
)
