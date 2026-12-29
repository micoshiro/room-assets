import { expect, test } from '@playwright/test'
import { DEMO_PASSWORD } from '../../src/config/demoAuth'
import { DEMO_EMAIL, loginAsDemo } from '../helpers'

test.describe('Вход в приложение', () => {
  test('без входа показывает только форму и не открывает основной интерфейс', async ({ page }) => {
    await page.goto('/#bookings')
    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Расписание аудиторий' })).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toHaveCount(0)

    await page.getByLabel(/^Email/).fill(DEMO_EMAIL)
    await page.getByLabel(/^Пароль/).fill('wrong-password')
    await page.getByRole('button', { name: /^Войти/ }).click()

    await expect(page.getByText('Неверный email или пароль')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()
  })

  test('после входа открывает основной интерфейс, запоминает сессию и выходит', async ({
    page,
  }) => {
    await loginAsDemo(page)
    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()
    await expect(page.getByText('Конференц-зал').first()).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toBeVisible()

    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()
    await expect(page.getByText('Конференц-зал').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toHaveCount(0)

    await page.getByRole('button', { name: 'Открыть меню пользователя' }).click()
    await page.getByRole('menuitem', { name: 'Выйти' }).click()

    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => localStorage.getItem('rb:user'))).toBeNull()
  })

  test('подставляет данные демо-аккаунта из карточки', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()

    await page.getByRole('button', { name: /Мария Петрова/ }).click()
    await expect(page.getByLabel(/^Email/)).toHaveValue(DEMO_EMAIL)
    await expect(page.getByLabel(/^Пароль/)).toHaveValue(DEMO_PASSWORD)

    await page.getByRole('button', { name: /^Войти/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()
  })

  test('регистрирует новый аккаунт и пускает в приложение', async ({ page }) => {
    const email = `new.user.${Date.now()}@example.com`
    const password = 'secret123'

    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()

    await page.getByRole('button', { name: 'Зарегистрироваться', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Регистрация аккаунта' })).toBeVisible()

    await page.getByLabel(/^Имя/).fill('Новый Пользователь')
    await page.getByLabel(/^Email/).fill(email)
    await page.getByLabel(/^Пароль/).fill(password)
    await page.getByLabel(/^Повторите пароль/).fill(password)
    await page.getByRole('button', { name: 'Зарегистрироваться', exact: true }).click()

    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()
    await expect(page.getByText('Новый Пользователь', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Открыть меню пользователя' }).click()
    await page.getByRole('menuitem', { name: 'Выйти' }).click()
    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()

    await page.getByLabel(/^Email/).fill(email)
    await page.getByLabel(/^Пароль/).fill(password)
    await page.getByRole('button', { name: /^Войти/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()
  })
})
