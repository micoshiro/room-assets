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

  it('registers a new account and logs in with it', async () => {
    app = await createTestApp()
    const register = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        name: '  Новый Пользователь  ',
        email: 'New.User@Example.com',
        password: 'secret123',
      },
    })

    expect(register.statusCode).toBe(201)
    const created = register.json() as { id: string; email: string; name: string }
    expect(created).toMatchObject({
      email: 'new.user@example.com',
      name: 'Новый Пользователь',
    })
    expect(created.id).toBeTruthy()
    expect(register.json().passwordHash).toBeUndefined()

    const stored = fake.users.find((user) => user.email === 'new.user@example.com')
    expect(stored?.passwordHash).toMatch(/^scrypt\$/)
    expect(stored?.passwordHash).not.toContain('secret123')

    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'NEW.USER@example.com', password: 'secret123' },
    })
    expect(login.statusCode).toBe(200)
    expect(login.json()).toMatchObject({
      id: created.id,
      email: 'new.user@example.com',
      name: 'Новый Пользователь',
    })
  })

  it('rejects duplicate registration with 409', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { name: 'Дубликат', email: 'maria@example.com', password: 'secret123' },
    })

    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({
      status: 409,
      detail: 'Пользователь с таким email уже существует',
    })
  })

  it('validates registration fields', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { name: 'Пользователь', email: 'bad-email', password: '123' },
    })

    expect(response.statusCode).toBe(400)
    expect(response.headers['content-type']).toContain('application/problem+json')
    expect(Array.isArray(response.json().errors)).toBe(true)
  })

  it('does not expose password hashes in /api/users', async () => {
    app = await createTestApp()
    await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { name: 'Новый', email: 'new@example.com', password: 'secret123' },
    })

    const response = await app.inject({ method: 'GET', url: '/api/users' })
    expect(response.statusCode).toBe(200)
    for (const user of response.json() as Array<Record<string, unknown>>) {
      expect(user.passwordHash).toBeUndefined()
    }
  })
})
