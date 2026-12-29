import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { Header } from './Header'
import { renderWithProviders } from '@/tests/renderWithProviders'

describe('Header', () => {
  it('renders navigation and calls onNavigate', async () => {
    const onNavigate = vi.fn()
    renderWithProviders(<Header activeNavId="catalog" onNavigate={onNavigate} />)

    expect(screen.getByText('Room & Assets')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /бронирования/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /бронирования/i }))
    expect(onNavigate).toHaveBeenCalledWith('bookings')
  })

  it('shows a saved demo user in the header', async () => {
    localStorage.setItem(
      'rb:user',
      JSON.stringify({ id: 'u-1', name: 'Мария Петрова', email: 'maria@example.com' }),
    )

    renderWithProviders(<Header activeNavId="catalog" onNavigate={vi.fn()} />)

    expect(await screen.findByText('Мария Петрова')).toBeInTheDocument()
    expect(screen.getByText('МП')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /открыть меню пользователя/i })).toBeInTheDocument()
  })
})
