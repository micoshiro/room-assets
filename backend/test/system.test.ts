import { afterEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { createTestApp, fake } from './helpers.js'

let app: FastifyInstance

afterEach(async () => {
  await app?.close()
})

describe('System routes', () => {
  it('GET /api/health returns ok when database responds', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/health' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ ok: true })
  })

  it('GET /api/health returns 503 Problem Details when database is unavailable', async () => {
    app = await createTestApp()
    fake.failHealth = true
    const response = await app.inject({ method: 'GET', url: '/api/health' })

    expect(response.statusCode).toBe(503)
    expect(response.headers['content-type']).toContain('application/problem+json')
    expect(response.json()).toMatchObject({
      status: 503,
      detail: 'Database ping failed',
      instance: '/api/health',
    })
  })

  it('GET /api/users returns users', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/users' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual([
      { id: 'u-2', email: 'ivan@example.com', name: 'Иван Смирнов' },
      { id: 'u-1', email: 'maria@example.com', name: 'Мария Петрова' },
    ])
  })

  it('GET /api/equipment returns equipment catalog', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/equipment' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual(
      expect.arrayContaining([{ key: 'projector', label: 'Проектор' }]),
    )
  })

  it('GET /openapi.json exposes documented routes', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'GET', url: '/openapi.json' })

    expect(response.statusCode).toBe(200)
    const spec = response.json() as { paths: Record<string, unknown> }
    expect(spec.paths['/api/rooms']).toBeDefined()
    expect(spec.paths['/api/bookings']).toBeDefined()
    expect(spec.paths['/api/availability/check']).toBeDefined()
  })

  it('GET /docs serves Scalar documentation', async () => {
    app = await createTestApp()
    const redirect = await app.inject({ method: 'GET', url: '/docs' })
    expect(redirect.statusCode).toBe(301)

    const response = await app.inject({ method: 'GET', url: '/docs/' })
    expect(response.statusCode).toBe(200)
    expect(response.headers['content-type']).toContain('text/html')
  })

  it('returns RFC 9457 Problem Details for unknown routes', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/unknown' })

    expect(response.statusCode).toBe(404)
    expect(response.headers['content-type']).toContain('application/problem+json')
    expect(response.json()).toMatchObject({
      status: 404,
      title: 'Not Found',
      instance: '/api/unknown',
    })
  })
})
