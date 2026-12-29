import { afterEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { createTestApp, fake } from './helpers.js'

let app: FastifyInstance

afterEach(async () => {
  await app?.close()
})

describe('Auth API', () => {
  it('logs in the seeded demo account', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'maria@example.com', password: 'room-assets' },
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      id: 'u-1',
      email: 'maria@example.com',
      name: 'Мария Петрова',
    })
    expect(response.json().passwordHash).toBeUndefined()
  })

  it('rejects invalid credentials with 401', async () => {
    app = await createTestApp()

    const wrongPassword = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'maria@example.com', password: 'wrong-password' },
    })
    expect(wrongPassword.statusCode).toBe(401)
    expect(wrongPassword.headers['content-type']).toContain('application/problem+json')
    expect(wrongPassword.json()).toMatchObject({
      status: 401,
      detail: 'Неверный email или пароль',
    })

    const unknownEmail = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'unknown@example.com', password: 'room-assets' },
    })
    expect(unknownEmail.statusCode).toBe(401)
  })

  it('does not expose a registration endpoint', async () => {
    app = await createTestApp()
    const before = fake.users.length
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { name: 'Новый', email: 'new@example.com', password: 'secret123' },
    })

    expect(response.statusCode).toBe(404)
    expect(response.headers['content-type']).toContain('application/problem+json')
    expect(fake.users).toHaveLength(before)
  })

  it('does not expose password hashes in /api/users', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/users' })
    expect(response.statusCode).toBe(200)
    for (const user of response.json() as Array<Record<string, unknown>>) {
      expect(user.passwordHash).toBeUndefined()
    }
  })
})
