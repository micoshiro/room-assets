import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import type { Room } from '@/types/domain'
import { RoomsTable } from './RoomsTable'
import { renderWithProviders } from '@/tests/renderWithProviders'

const room: Room = {
  id: 'room-1',
  code: '201',
  name: 'Конференц-зал',
  capacity: 50,
  equipment: ['projector', 'wifi'],
  status: 'available',
  note: 'Для лекций',
  createdAt: '2030-01-01T00:00:00.000Z',
  updatedAt: '2030-01-01T00:00:00.000Z',
}

describe('RoomsTable', () => {
  it('renders a room and triggers row actions', async () => {
    const onView = vi.fn()
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    renderWithProviders(
      <RoomsTable
        rooms={[room]}
        loading={false}
        onView={onView}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    )

    expect(screen.getByText('Конференц-зал')).toBeInTheDocument()
    expect(screen.getByText('Проектор')).toBeInTheDocument()
    expect(screen.getByText('Wi-Fi')).toBeInTheDocument()
    expect(screen.getByText('Доступна')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Подробнее об аудитории 201' }))
    await userEvent.click(screen.getByRole('button', { name: 'Редактировать аудиторию 201' }))
    await userEvent.click(screen.getByRole('button', { name: 'Удалить аудиторию 201' }))

    expect(onView).toHaveBeenCalledWith(room)
    expect(onEdit).toHaveBeenCalledWith(room)
    expect(onDelete).toHaveBeenCalledWith(room)
  })

  it('shows an empty state', () => {
    renderWithProviders(<RoomsTable rooms={[]} loading={false} />)
    expect(screen.getByText('Аудитории не найдены')).toBeInTheDocument()
  })

  it('shows an error and retries', async () => {
    const onRetry = vi.fn()
    renderWithProviders(
      <RoomsTable rooms={[]} loading={false} error="Сервер недоступен" onRetry={onRetry} />,
    )

    expect(screen.getByText('Сервер недоступен')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
