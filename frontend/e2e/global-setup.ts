import { chromium } from '@playwright/test'
import { loginAsDemo } from './helpers'

export default async function globalSetup() {
  const baseURL = process.env.UI_E2E_BASE_URL ?? 'http://127.0.0.1:5174'
  const browser = await chromium.launch()
  const context = await browser.newContext({ baseURL })
  const page = await context.newPage()

  try {
    await page.goto(baseURL, { waitUntil: 'domcontentloaded' })
    await page
      .getByRole('heading', { name: 'Вход в систему' })
      .waitFor({ timeout: 60_000 })
    await loginAsDemo(page)
    await page.getByText('Конференц-зал').first().waitFor({ timeout: 30_000 })
    await page.waitForLoadState('networkidle').catch(() => undefined)
  } finally {
    await browser.close()
  }
}
