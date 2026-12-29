import { afterEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { createTestApp } from './helpers.js'

let app: FastifyInstance

afterEach(async () => {
  await app?.close()
})

const interval = {
  startsAt: '2030-01-10T10:00:00.000Z',
  endsAt: '2030-01-10T12:00:00.000Z',
}

describe('Availability API', () => {
  it('returns only suitable free rooms', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/availability/check',
      payload: { ...interval, capacityMin: 40, equipment: ['projector'] },
    })

    expect(response.statusCode).toBe(200)
    const body = response.json() as { items: Array<{ code: string }> }
    expect(body.items.map((room) => room.code)).toEqual(['101'])
  })

  it('excludes maintenance rooms and rooms with conflicts, but includes cancelled bookings', async () => {
    app = await createTestApp()

    const withoutFilter = await app.inject({
      method: 'POST',
      url: '/api/availability/check',
      payload: interval,
    })
    expect(withoutFilter.json().items.map((room: { code: string }) => room.code)).toEqual([
      '301',
      '102',
      '101',
    ])

    await app.inject({
      method: 'PATCH',
      url: '/api/bookings/booking-1',
      payload: { status: 'cancelled' },
    })
    const afterCancel = await app.inject({
      method: 'POST',
      url: '/api/availability/check',
      payload: interval,
    })
    expect(afterCancel.json().items.map((room: { code: string }) => room.code)).toContain('201')
  })

  it('checks capacity and equipment', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/availability/check',
      payload: { ...interval, capacityMin: 30, equipment: ['computers'] },
    })

    expect(response.json().items.map((room: { code: string }) => room.code)).toEqual(['102'])
  })

  it('validates interval', async () => {
    app = await createTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/availability/check',
      payload: {
        startsAt: '2030-01-10T12:00:00.000Z',
        endsAt: '2030-01-10T10:00:00.000Z',
      },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({
      status: 400,
      detail: 'Окончание должно быть позже начала',
    })
  })
})
