import { describe, expect, it } from 'vitest'
import {
  formatDuration,
  formatUtc,
  fromLocalInputValue,
  toLocalInputValue,
} from './date'

describe('date utils', () => {
  it('keeps the same moment when converting local input to ISO and back', () => {
    const local = '2030-01-10T13:45'
    const iso = fromLocalInputValue(local)
    expect(iso).toMatch(/Z$/)
    expect(toLocalInputValue(iso)).toBe(local)
  })

  it('throws on an invalid local date', () => {
    expect(() => fromLocalInputValue('not-a-date')).toThrow()
  })

  it('formats UTC and duration', () => {
    expect(formatUtc('2030-01-10T13:00:00+03:00')).toBe('2030-01-10T10:00:00Z')
    expect(
      formatDuration('2030-01-10T10:00:00.000Z', '2030-01-10T12:30:00.000Z'),
    ).toBe('2 ч 30 мин')
    expect(
      formatDuration('2030-01-10T10:00:00.000Z', '2030-01-10T10:45:00.000Z'),
    ).toBe('45 мин')
  })
})
