import { expect, test } from '@playwright/test'
import { loginAsDemo } from '../helpers'

test.describe('Стек Docker Compose', () => {
  test('фронтенд, NGINX, backend и PostgreSQL работают вместе', async ({ page, request }) => {
    const health = await request.get('/api/health')
    expect(health.ok()).toBeTruthy()
    expect(await health.json()).toEqual({ ok: true })

    const roomsResponse = await request.get('/api/rooms?page_size=100')
    expect(roomsResponse.ok()).toBeTruthy()
    const rooms = (await roomsResponse.json()) as {
      items: Array<{ id: string; code: string; status: string }>
      total: number
    }
    expect(rooms.total).toBeGreaterThan(0)

    await loginAsDemo(page)
    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()
    await expect(page.getByText('Конференц-зал').first()).toBeVisible()

    const room = rooms.items.find((item) => item.status !== 'maintenance')
    expect(room).toBeTruthy()
    if (!room) return

    const title = `Stack E2E ${Date.now()}`
    const create = await request.post('/api/bookings', {
      data: {
        title,
        roomId: room.id,
        startsAt: '2035-06-01T09:00:00.000Z',
        endsAt: '2035-06-01T10:00:00.000Z',
        organizerName: 'E2E',
        participantsCount: 5,
      },
    })
    expect(create.status()).toBe(201)
    const booking = (await create.json()) as { id: string }

    const conflict = await request.post('/api/bookings', {
      data: {
        title: `${title} conflict`,
        roomId: room.id,
        startsAt: '2035-06-01T09:30:00.000Z',
        endsAt: '2035-06-01T10:30:00.000Z',
      },
    })
    expect(conflict.status()).toBe(409)

    await page.getByRole('button', { name: 'Бронирования' }).click()
    await expect(page.getByRole('heading', { name: 'Расписание аудиторий' })).toBeVisible()
    await expect(page.getByText(title)).toBeVisible()

    const remove = await request.delete(`/api/bookings/${booking.id}`)
    expect(remove.status()).toBe(204)
  })

  test('регистрирует аккаунт в PostgreSQL и пускает в приложение', async ({ page, request }) => {
    const email = `stack.user.${Date.now()}@example.com`
    const password = 'secret123'

    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()
    await page.getByRole('button', { name: 'Зарегистрироваться', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Регистрация аккаунта' })).toBeVisible()

    await page.getByLabel(/^Имя/).fill('Stack Пользователь')
    await page.getByLabel(/^Email/).fill(email)
    await page.getByLabel(/^Пароль/).fill(password)
    await page.getByLabel(/^Повторите пароль/).fill(password)
    await page.getByRole('button', { name: 'Зарегистрироваться', exact: true }).click()

    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()
    await expect(page.getByText('Stack Пользователь', { exact: true })).toBeVisible()

    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Открыть меню пользователя' }).click()
    await page.getByRole('menuitem', { name: 'Выйти' }).click()
    await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()

    await page.getByLabel(/^Email/).fill(email)
    await page.getByLabel(/^Пароль/).fill(password)
    await page.getByRole('button', { name: /^Войти/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }),
    ).toBeVisible()

    const usersResponse = await request.get('/api/users')
    expect(usersResponse.ok()).toBeTruthy()
    const users = (await usersResponse.json()) as Array<{ email: string }>
    expect(users.some((user) => user.email === email)).toBe(true)
  })
})
