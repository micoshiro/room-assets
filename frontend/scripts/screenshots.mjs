import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const outputDir = resolve(import.meta.dirname, '../../docs')
const baseUrl = (process.env.APP_URL ?? 'http://127.0.0.1:5173').replace(/\/$/, '')
await mkdir(outputDir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
})

await page.goto(baseUrl)
await page.getByRole('heading', { name: 'Вход в систему' }).waitFor()
await page.screenshot({ path: resolve(outputDir, 'login.png'), fullPage: true })

await page.getByLabel(/^Email/).fill('maria@example.com')
await page.getByLabel(/^Пароль/).fill('room-assets')
await page.getByRole('button', { name: /^Войти/ }).click()
await page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }).waitFor()
await page.getByText('Конференц-зал').first().waitFor()

await page
  .getByText(/Добро пожаловать/)
  .waitFor({ state: 'hidden', timeout: 10_000 })
  .catch(() => undefined)
await page.screenshot({ path: resolve(outputDir, 'catalog.png'), fullPage: true })

await page.goto(`${baseUrl}/#bookings`)
await page.getByRole('heading', { name: 'Расписание аудиторий' }).waitFor()
await page.getByText('Лекция по машинному обучению').first().waitFor()
await page.screenshot({ path: resolve(outputDir, 'bookings.png'), fullPage: true })

await browser.close()
console.log(`Screenshots saved to ${outputDir}`)
