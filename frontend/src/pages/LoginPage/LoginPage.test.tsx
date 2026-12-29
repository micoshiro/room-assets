import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor } from '@testing-library/react'
import { LoginPage } from './LoginPage'
import { useAuth } from '@/context/auth'
import { DEMO_ACCOUNT, DEMO_PASSWORD } from '@/config/demoAuth'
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

function LoginHarness() {
  const { user, signOut } = useAuth()

  if (!user) {
    return <LoginPage onSuccess={() => undefined} />
  }

  return (
    <div>
      <h1>Основной интерфейс</h1>
      <p>{user.name}</p>
      <p>{user.email}</p>
      <button type="button" onClick={signOut}>
        Выйти
      </button>
    </div>
  )
}

const emailField = () => screen.getByLabelText(/^Email/)
const passwordField = () => screen.getByLabelText(/^Пароль/)
const submitButton = () => screen.getByRole('button', { name: /^Войти/ })

describe('LoginPage', () => {
  it('shows only demo login and enters the application', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginHarness />)

    expect(screen.getByRole('heading', { name: 'Вход в систему' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Регистрация/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Зарегистрироваться/i })).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/^Имя/)).not.toBeInTheDocument()
    expect(screen.queryByText('Нет аккаунта?')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Основной интерфейс' })).not.toBeInTheDocument()

    await user.type(emailField(), DEMO_ACCOUNT.email)
    await user.type(passwordField(), DEMO_PASSWORD)
    await user.click(submitButton())

    expect(await screen.findByRole('heading', { name: 'Основной интерфейс' })).toBeInTheDocument()
    expect(screen.getByText('Мария Петрова')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Вход в систему' })).not.toBeInTheDocument()

    await waitFor(() => {
      expect(localStorage.getItem('rb:user')).toContain('maria@example.com')
    })

    await user.click(screen.getByRole('button', { name: 'Выйти' }))
    expect(await screen.findByRole('heading', { name: 'Вход в систему' })).toBeInTheDocument()
  })

  it('shows an error for invalid credentials and stays on the login form', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginHarness />)

    await user.type(emailField(), DEMO_ACCOUNT.email)
    await user.type(passwordField(), 'wrong-password')
    await user.click(submitButton())

    expect(await screen.findByText('Неверный email или пароль')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Вход в систему' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Основной интерфейс' })).not.toBeInTheDocument()
  })

  it('fills the form from the demo account card and allows sign in', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginHarness />)

    await user.click(screen.getByRole('button', { name: /Мария Петрова/ }))
    expect(emailField()).toHaveValue(DEMO_ACCOUNT.email)
    expect(passwordField()).toHaveValue(DEMO_PASSWORD)

    await user.click(submitButton())
    expect(await screen.findByRole('heading', { name: 'Основной интерфейс' })).toBeInTheDocument()
  })
})
