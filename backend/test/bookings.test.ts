import { afterEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { createTestApp } from './helpers.js'

let app: FastifyInstance

afterEach(async () => {
  await app?.close()
})

const payload = {
  title: 'Новая бронь',
  roomId: 'room-1',
  startsAt: '2030-01-10T09:00:00.000Z',
  endsAt: '2030-01-10T10:00:00.000Z',
}

describe('Bookings API', () => {
  it('creates a booking and stores time in UTC', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: {
        ...payload,
        startsAt: '2030-01-10T12:00:00+03:00',
        endsAt: '2030-01-10T13:00:00+03:00',
        organizerName: 'Мария Петрова',
        participantsCount: 12,
      },
    })

    expect(response.statusCode).toBe(201)
    expect(response.json()).toMatchObject({
      title: 'Новая бронь',
      roomId: 'room-1',
      room: { code: '101', name: 'Лекционная аудитория' },
      startsAt: '2030-01-10T09:00:00.000Z',
      endsAt: '2030-01-10T10:00:00.000Z',
      status: 'active',
      participantsCount: 12,
    })
  })

  it('rejects overlapping booking with 409 and conflict details', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: {
        title: 'Конфликтующая бронь',
        roomId: 'room-3',
        startsAt: '2030-01-10T11:00:00.000Z',
        endsAt: '2030-01-10T13:00:00.000Z',
      },
    })

    expect(response.statusCode).toBe(409)
    expect(response.headers['content-type']).toContain('application/problem+json')
    const problem = response.json() as {
      status: number
      detail: string
      conflicts: Array<{ id: string; title: string }>
    }
    expect(problem).toMatchObject({
      status: 409,
      detail: 'Интервал пересекается с существующей бронью',
    })
    expect(problem.conflicts[0]).toMatchObject({
      id: 'booking-1',
      title: 'Лекция по машинному обучению',
    })
  })

  it('allows overlapping intervals in different rooms', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: {
        title: 'Та же бронь в другой аудитории',
        roomId: 'room-1',
        startsAt: '2030-01-10T10:00:00.000Z',
        endsAt: '2030-01-10T12:00:00.000Z',
      },
    })

    expect(response.statusCode).toBe(201)
    expect(response.json()).toMatchObject({
      roomId: 'room-1',
      startsAt: '2030-01-10T10:00:00.000Z',
      endsAt: '2030-01-10T12:00:00.000Z',
    })
  })

  it('allows adjacent intervals [start, end)', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: {
        title: 'Соседняя бронь',
        roomId: 'room-3',
        startsAt: '2030-01-10T12:00:00.000Z',
        endsAt: '2030-01-10T13:00:00.000Z',
      },
    })

    expect(response.statusCode).toBe(201)
  })

  it('rejects booking in maintenance room', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: { ...payload, roomId: 'room-4' },
    })

    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({
      status: 409,
      detail: 'Аудитория 202 находится на обслуживании',
    })
  })

  it('rejects booking for unknown room', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: { ...payload, roomId: 'missing' },
    })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ status: 404, detail: 'Аудитория не найдена' })
  })

  it('validates interval and required fields', async () => {
    app = await createTestApp()

    const reversed = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: {
        ...payload,
        startsAt: '2030-01-10T12:00:00.000Z',
        endsAt: '2030-01-10T10:00:00.000Z',
      },
    })
    expect(reversed.statusCode).toBe(400)
    expect(reversed.json()).toMatchObject({
      status: 400,
      detail: 'Окончание должно быть позже начала',
    })

    const missingTitle = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: { roomId: 'room-1', startsAt: payload.startsAt, endsAt: payload.endsAt },
    })
    expect(missingTitle.statusCode).toBe(400)
    expect(missingTitle.headers['content-type']).toContain('application/problem+json')
  })

  it('updates a booking and checks conflicts against other bookings', async () => {
    app = await createTestApp()
    const created = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: {
        title: 'Соседняя бронь',
        roomId: 'room-3',
        startsAt: '2030-01-10T12:00:00.000Z',
        endsAt: '2030-01-10T13:00:00.000Z',
      },
    })
    const id = (created.json() as { id: string }).id

    const conflict = await app.inject({
      method: 'PATCH',
      url: `/api/bookings/${id}`,
      payload: { startsAt: '2030-01-10T11:00:00.000Z' },
    })
    expect(conflict.statusCode).toBe(409)

    const moved = await app.inject({
      method: 'PATCH',
      url: `/api/bookings/${id}`,
      payload: { startsAt: '2030-01-10T13:00:00.000Z', endsAt: '2030-01-10T14:00:00.000Z' },
    })
    expect(moved.statusCode).toBe(200)
    expect(moved.json()).toMatchObject({
      startsAt: '2030-01-10T13:00:00.000Z',
      endsAt: '2030-01-10T14:00:00.000Z',
    })
  })

  it('cancels and restores a booking', async () => {
    app = await createTestApp()
    const cancelled = await app.inject({
      method: 'PATCH',
      url: '/api/bookings/booking-1',
      payload: { status: 'cancelled' },
    })
    expect(cancelled.statusCode).toBe(200)
    expect(cancelled.json().status).toBe('cancelled')

    const restored = await app.inject({
      method: 'PATCH',
      url: '/api/bookings/booking-1',
      payload: { status: 'active' },
    })
    expect(restored.statusCode).toBe(200)
    expect(restored.json().status).toBe('active')
  })

  it('lists bookings with filters', async () => {
    app = await createTestApp()

    const all = await app.inject({ method: 'GET', url: '/api/bookings' })
    expect(all.statusCode).toBe(200)
    expect(all.json().total).toBe(1)
    expect(all.json().items[0]).toMatchObject({
      id: 'booking-1',
      room: { code: '201' },
    })

    const search = await app.inject({
      method: 'GET',
      url: '/api/bookings?q=машинному',
    })
    expect(search.json().total).toBe(1)

    const dateRange = await app.inject({
      method: 'GET',
      url: '/api/bookings?date_from=2030-01-10T11:00:00.000Z&date_to=2030-01-10T11:30:00.000Z',
    })
    expect(dateRange.json().total).toBe(1)

    const outside = await app.inject({
      method: 'GET',
      url: '/api/bookings?date_from=2030-02-01T00:00:00.000Z',
    })
    expect(outside.json().total).toBe(0)
  })

  it('gets, creates and deletes a booking', async () => {
    app = await createTestApp()
    const created = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload,
    })
    const id = (created.json() as { id: string }).id

    const fetched = await app.inject({ method: 'GET', url: `/api/bookings/${id}` })
    expect(fetched.statusCode).toBe(200)
    expect(fetched.json().title).toBe('Новая бронь')

    const deleted = await app.inject({ method: 'DELETE', url: `/api/bookings/${id}` })
    expect(deleted.statusCode).toBe(204)

    const check = await app.inject({ method: 'GET', url: `/api/bookings/${id}` })
    expect(check.statusCode).toBe(404)
  })

  it('returns 404 for unknown booking', async () => {
    app = await createTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/bookings/missing' })
    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ status: 404, detail: 'Бронирование не найдено' })
  })
})
