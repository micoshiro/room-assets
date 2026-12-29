import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { CatalogPage } from './CatalogPage'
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

describe('CatalogPage', () => {
  it('loads the room catalog from MSW', async () => {
    renderWithProviders(<CatalogPage />)

    expect(await screen.findByText('Конференц-зал')).toBeInTheDocument()
    expect(screen.getByText('Лекционная аудитория')).toBeInTheDocument()
    expect(screen.getByText(/Найдено аудиторий:/)).toBeInTheDocument()
  })

  it('filters rooms by search query', async () => {
    const user = userEvent.setup()
    renderWithProviders(<CatalogPage />)
    await screen.findByText('Лекционная аудитория')

    await user.type(
      screen.getByLabelText('Поиск по номеру или названию'),
      'Конференц',
    )

    await waitFor(() => {
      expect(screen.getByText('Конференц-зал')).toBeInTheDocument()
      expect(screen.queryByText('Лекционная аудитория')).not.toBeInTheDocument()
    })
  })

  it('creates a new room through the dialog', async () => {
    const user = userEvent.setup()
    renderWithProviders(<CatalogPage />)
    await screen.findByText('Конференц-зал')

    await user.click(screen.getByRole('button', { name: /добавить аудиторию/i }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Номер аудитории/), '901')
    await user.type(within(dialog).getByLabelText(/^Название/), 'Новая аудитория')
    await user.type(within(dialog).getByLabelText(/Вместимость, человек/), '15')
    await user.click(within(dialog).getByRole('button', { name: 'Создать аудиторию' }))

    expect(await screen.findByText('Новая аудитория')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })
})
