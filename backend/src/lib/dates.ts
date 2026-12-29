import { AppError } from './errors.js'

export function parseDate(value: string, fieldName: string): Date {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) {
    throw new AppError(400, `Некорректная дата в поле ${fieldName}`, 'VALIDATION_ERROR')
  }
  return date
}

export function assertInterval(start: Date, end: Date): void {
  if (start.getTime() >= end.getTime()) {
    throw new AppError(400, 'Окончание должно быть позже начала', 'VALIDATION_ERROR')
  }
}

export function toIso(value: Date): string {
  return value.toISOString()
}
