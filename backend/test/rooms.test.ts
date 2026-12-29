import { afterEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { createTestApp } from './helpers.js'

let app: FastifyInstance

afterEach(async () => {
  await app?.close()
})

describe('Rooms API', () => {
  it('lists rooms with search and filters', async () => {
    app = await createTestApp()

    const search = await app.inject({
      method: 'GET',
      url: '/api/rooms?q=конференц',
    })
    expect(search.statusCode).toBe(200)
    expect(search.json()).toMatchObject({
      page: 1,
      page_size: 10,
      total: 1,
      items: [{ code: '201', name: 'Конференц-зал' }],
    })

    const maintenance = await app.inject({
      method: 'GET',
      url: '/api/rooms?status=maintenance',
    })
    expect(maintenance.json().items).toHaveLength(1)
    expect(maintenance.json().items[0].code).toBe('202')

    const equipment = await app.inject({
      method: 'GET',
      url: '/api/rooms?equipment=projector,wifi',
    })
    expect(equipment.json().total).toBe(3)

    const capacity = await app.inject({
      method: 'GET',
      url: '/api/rooms?capacity_min=50',
    })
    expect(capacity.json().items.map((room: { code: string }) => room.code)).toEqual(['101', '201'])
  })

  it('paginates the catalog', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'GET',
      url: '/api/rooms?page=2&page_size=2',
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      page: 2,
      page_size: 2,
      total: 5,
      items: [{ code: '201' }, { code: '202' }],
    })
  })

  it('creates a room', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/rooms',
      payload: {
        code: '501',
        name: 'Новая аудитория',
        capacity: 42,
        equipment: ['projector', 'wifi'],
        note: 'Тестовое примечание',
      },
    })

    expect(response.statusCode).toBe(201)
    expect(response.json()).toMatchObject({
      code: '501',
      name: 'Новая аудитория',
      capacity: 42,
      equipment: ['projector', 'wifi'],
      status: 'available',
    })
  })

  it('rejects duplicate room code with 409', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/rooms',
      payload: { code: '101', name: 'Дубликат', capacity: 10 },
    })

    expect(response.statusCode).toBe(409)
    expect(response.headers['content-type']).toContain('application/problem+json')
    expect(response.json()).toMatchObject({
      status: 409,
      detail: 'Аудитория с номером 101 уже существует',
    })
  })

  it('returns validation errors as Problem Details', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/rooms',
      payload: { code: '', name: 'Без номера', capacity: -1 },
    })

    expect(response.statusCode).toBe(400)
    expect(response.headers['content-type']).toContain('application/problem+json')
    const problem = response.json() as { status: number; errors: string[] }
    expect(problem.status).toBe(400)
    expect(Array.isArray(problem.errors)).toBe(true)
    expect(problem.errors.length).toBeGreaterThan(0)
  })

  it('updates a room', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'PATCH',
      url: '/api/rooms/room-1',
      payload: { name: 'Обновлённая лекционная', capacity: 130, status: 'maintenance' },
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      id: 'room-1',
      name: 'Обновлённая лекционная',
      capacity: 130,
      status: 'maintenance',
    })
  })

  it('returns 404 for unknown room', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/rooms/missing' })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ status: 404, detail: 'Аудитория не найдена' })
  })

  it('does not delete a room with bookings', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'DELETE', url: '/api/rooms/room-3' })

    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({
      status: 409,
      detail: 'Нельзя удалить аудиторию, у которой есть бронирования',
    })
  })

  it('deletes a room without bookings', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'DELETE', url: '/api/rooms/room-5' })

    expect(response.statusCode).toBe(204)
    const check = await app.inject({ method: 'GET', url: '/api/rooms/room-5' })
    expect(check.statusCode).toBe(404)
  })
})
