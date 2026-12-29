import type { Page } from '@playwright/test'
import { DEMO_ACCOUNT, DEMO_PASSWORD } from '../src/config/demoAuth'

const pad = (value: number) => String(value).padStart(2, '0')

export const DEMO_EMAIL = DEMO_ACCOUNT.email

export function localDateTime(daysFromNow: number, hour: number, minute = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + daysFromNow)
  date.setHours(hour, minute, 0, 0)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export async function loginAsDemo(page: Page, email = DEMO_EMAIL): Promise<void> {
  await page.goto('/')
  await page.getByRole('heading', { name: 'Вход в систему' }).waitFor()
  await page.getByLabel(/^Email/).fill(email)
  await page.getByLabel(/^Пароль/).fill(DEMO_PASSWORD)
  await page.getByRole('button', { name: /^Войти/ }).click()
  await page.getByRole('heading', { name: 'Аудитории и доступное оборудование' }).waitFor()
}
