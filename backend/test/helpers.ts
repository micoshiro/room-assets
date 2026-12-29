import type { FastifyInstance } from 'fastify'
import { buildApp } from '../src/app.js'
import { FakePrisma, asPrismaClient } from './fakePrisma.js'

export const fake = new FakePrisma()

export async function createTestApp(): Promise<FastifyInstance> {
  fake.reset()
  const app = await buildApp({
    prisma: asPrismaClient(fake),
    logger: false,
  })
  await app.ready()
  return app
}
