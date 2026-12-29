import { expect, test } from '@playwright/test'
import { loginAsDemo } from '../helpers'

test.describe('Каталог аудиторий', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsDemo(page)
    await expect(page.getByText('Конференц-зал').first()).toBeVisible()
  })

  test('ищет аудитории по названию', async ({ page }) => {
    await page.getByLabel(/Поиск по номеру или названию/).fill('Конференц')

    await expect(page.getByText('Лекционная аудитория')).toHaveCount(0)
    await expect(page.getByText('Конференц-зал').first()).toBeVisible()
  })

  test('создаёт новую аудиторию', async ({ page }) => {
    await page.getByRole('button', { name: /Добавить аудиторию/ }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    await dialog.getByLabel(/Номер аудитории/).fill('901')
    await dialog.getByLabel(/^Название/).fill('E2E аудитория')
    await dialog.getByLabel(/Вместимость, человек/).fill('15')
    await dialog.getByRole('button', { name: 'Создать аудиторию' }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByText('E2E аудитория')).toBeVisible()
  })
})
