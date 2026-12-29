import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { http as mswHttp, HttpResponse } from 'msw'
import { BookingFormDialog } from './BookingFormDialog'
import { mockDb, resetMockDatabase } from '@/mocks/db'
import { server } from '@/mocks/server'
import { renderWithProviders } from '@/tests/renderWithProviders'

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'bypass' })
})

afterEach(() => {
  server.resetHandlers()
})

beforeEach(() => {
  resetMockDatabase(mockDb)
})

afterAll(() => {
  server.close()
})

function renderDialog(onSaved = vi.fn()) {
  const onClose = vi.fn()
  renderWithProviders(
    <BookingFormDialog
      open
      mode="create"
      rooms={mockDb.rooms}
      onClose={onClose}
      onSaved={onSaved}
    />,
  )
  return { onSaved, onClose }
}

describe('BookingFormDialog', () => {
  it('shows validation messages and does not submit invalid data', async () => {
    const user = userEvent.setup()
    const { onSaved } = renderDialog()
    const submit = screen.getByRole('button', { name: 'Создать бронирование' })

    await user.click(submit)
    expect(await screen.findByText('Укажите название бронирования')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/^Название/), 'Проверка формы')
    fireEvent.change(screen.getByLabelText(/Количество участников/), {
      target: { value: '1.5' },
    })
    await user.click(submit)
    expect(await screen.findByText('Введите целое число не меньше 0')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Количество участников/), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText(/Начало/), {
      target: { value: '2030-01-10T12:00' },
    })
    fireEvent.change(screen.getByLabelText(/Окончание/), {
      target: { value: '2030-01-10T11:00' },
    })
    await user.click(submit)
    expect(await screen.findByText('Окончание должно быть позже начала')).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('submits local form values and sends booking times in UTC', async () => {
    const captured: { body?: Record<string, unknown> } = {}
    server.use(
      mswHttp.post('/api/bookings', async ({ request }) => {
        const data = (await request.json()) as Record<string, unknown>
        captured.body = data
        return HttpResponse.json(
          {
            id: 'booking-test',
            title: data.title,
            roomId: data.roomId,
            startsAt: data.startsAt,
            endsAt: data.endsAt,
            status: 'active',
            organizerName: data.organizerName,
            participantsCount: data.participantsCount,
            notes: data.notes,
            createdAt: '2030-01-01T00:00:00.000Z',
            updatedAt: '2030-01-01T00:00:00.000Z',
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    const { onSaved } = renderDialog()
    const defaultRoom = mockDb.rooms.find((room) => room.status === 'available') ?? mockDb.rooms[0]

    await user.type(screen.getByLabelText(/^Название/), 'Проверка UTC')
    fireEvent.change(screen.getByLabelText(/Количество участников/), { target: { value: '12' } })
    await user.type(screen.getByLabelText(/^Организатор/), 'Мария Петрова')
    await user.type(screen.getByLabelText(/^Комментарий/), 'Нужен проектор')
    fireEvent.change(screen.getByLabelText(/Начало/), {
      target: { value: '2030-01-10T10:00' },
    })
    fireEvent.change(screen.getByLabelText(/Окончание/), {
      target: { value: '2030-01-10T11:30' },
    })
    await user.click(screen.getByRole('button', { name: 'Создать бронирование' }))

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1)
    })
    expect(captured.body).toMatchObject({
      title: 'Проверка UTC',
      roomId: defaultRoom.id,
      organizerName: 'Мария Петрова',
      participantsCount: 12,
      notes: 'Нужен проектор',
    })
    expect(captured.body?.startsAt).toBe(new Date('2030-01-10T10:00').toISOString())
    expect(captured.body?.endsAt).toBe(new Date('2030-01-10T11:30').toISOString())
    expect(captured.body?.startsAt).toMatch(/Z$/)
    expect(captured.body?.endsAt).toMatch(/Z$/)
  })
})
