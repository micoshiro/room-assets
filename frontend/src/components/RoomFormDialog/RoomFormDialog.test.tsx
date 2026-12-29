import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { http as mswHttp, HttpResponse } from 'msw'
import { RoomFormDialog } from './RoomFormDialog'
import { server } from '@/mocks/server'
import { renderWithProviders } from '@/tests/renderWithProviders'

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'bypass' })
})

afterEach(() => {
  server.resetHandlers()
})

afterAll(() => {
  server.close()
})

describe('RoomFormDialog', () => {
  it('shows validation messages and submits the room fields', async () => {
    let captured: Record<string, unknown> | null = null
    server.use(
      mswHttp.post('/api/rooms', async ({ request }) => {
        const data = (await request.json()) as Record<string, unknown>
        captured = data
        return HttpResponse.json(
          {
            id: 'room-test',
            code: data.code,
            name: data.name,
            capacity: data.capacity,
            equipment: data.equipment,
            status: data.status,
            note: data.note ?? null,
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    const onClose = vi.fn()
    const onSaved = vi.fn()
    renderWithProviders(
      <RoomFormDialog open mode="create" onClose={onClose} onSaved={onSaved} />,
    )
    const dialog = await screen.findByRole('dialog')
    const submit = within(dialog).getByRole('button', { name: 'Создать аудиторию' })

    await user.click(submit)
    expect(await screen.findByText('Укажите номер аудитории')).toBeInTheDocument()
    expect(screen.getByText('Укажите название')).toBeInTheDocument()
    expect(screen.getByText('Введите целое число не меньше 0')).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()

    await user.type(within(dialog).getByLabelText(/Номер аудитории/), '901')
    await user.type(within(dialog).getByLabelText(/^Название/), 'Тестовая аудитория')
    await user.type(within(dialog).getByLabelText(/Вместимость/), '15')
    await user.click(within(dialog).getByText('Проектор'))
    await user.type(within(dialog).getByLabelText(/^Примечание/), 'Нужен ремонт')
    await user.click(submit)

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1)
    })
    expect(captured).toMatchObject({
      code: '901',
      name: 'Тестовая аудитория',
      capacity: 15,
      status: 'available',
      equipment: ['projector'],
      note: 'Нужен ремонт',
    })
  })
})
