import { expect, test } from '@playwright/test'
import { localDateTime, loginAsDemo } from '../helpers'

test.describe('Бронирования', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsDemo(page)
    await page.getByRole('button', { name: 'Бронирования' }).click()
    await expect(page.getByRole('heading', { name: 'Расписание аудиторий' })).toBeVisible()
    await expect(page.getByText('Лекция по машинному обучению')).toBeVisible()
  })

  test('блокирует пересечение и разрешает соседний интервал', async ({ page }) => {
    await page.getByRole('button', { name: /Новое бронирование/ }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    await dialog.getByLabel(/^Название/).fill('E2E бронирование')
    await dialog.getByRole('combobox', { name: 'Аудитория' }).click()
    await page.getByRole('option', { name: /201 — Конференц-зал/ }).click()

    await dialog.getByLabel(/Начало/).fill(localDateTime(1, 10, 30))
    await dialog.getByLabel(/Окончание/).fill(localDateTime(1, 11, 30))
    await dialog.getByRole('button', { name: 'Создать бронирование' }).click()

    await expect(dialog.getByText(/Интервал пересекается/)).toBeVisible()
    await expect(dialog).toBeVisible()

    await dialog.getByLabel(/Начало/).fill(localDateTime(1, 12, 0))
    await dialog.getByLabel(/Окончание/).fill(localDateTime(1, 13, 0))
    await dialog.getByRole('button', { name: 'Создать бронирование' }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByText('E2E бронирование', { exact: true })).toBeVisible()
  })

  test('подбирает свободную аудиторию', async ({ page }) => {
    await page.getByRole('button', { name: /Подобрать аудиторию/ }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    await dialog.getByLabel(/Начало/).fill(localDateTime(1, 10, 0))
    await dialog.getByLabel(/Окончание/).fill(localDateTime(1, 12, 0))
    await dialog.getByLabel(/Вместимость от/).fill('40')
    await dialog.getByText('Проектор', { exact: true }).click()
    await dialog.getByRole('button', { name: 'Подобрать аудитории' }).click()

    await expect(dialog.getByText(/Найдено подходящих аудиторий: 2/)).toBeVisible()
    await expect(dialog.getByText('Лекционная аудитория')).toBeVisible()
    await expect(dialog.getByText('Актовый зал')).toBeVisible()
    await expect(dialog.getByText('Конференц-зал')).toHaveCount(0)
  })
})
