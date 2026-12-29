import { describe, expect, it } from 'vitest'
import { intervalsOverlap, isValidInterval, type TimeInterval } from './overlap'

const base = {
  start: '2030-01-10T10:00:00.000Z',
  end: '2030-01-10T12:00:00.000Z',
}

const overlapping: Array<[string, TimeInterval]> = [
  ['частичное пересечение', { start: '2030-01-10T11:00:00.000Z', end: '2030-01-10T13:00:00.000Z' }],
  ['вложенный интервал', { start: '2030-01-10T10:30:00.000Z', end: '2030-01-10T11:30:00.000Z' }],
  ['базовый внутри другого', { start: '2030-01-10T09:00:00.000Z', end: '2030-01-10T13:00:00.000Z' }],
]

const nonOverlapping: Array<[string, TimeInterval]> = [
  ['касание концом вперёд', { start: '2030-01-10T12:00:00.000Z', end: '2030-01-10T13:00:00.000Z' }],
  ['касание концом назад', { start: '2030-01-10T09:00:00.000Z', end: '2030-01-10T10:00:00.000Z' }],
  ['промежуток между интервалами', { start: '2030-01-10T13:00:00.000Z', end: '2030-01-10T14:00:00.000Z' }],
]

describe('intervalsOverlap', () => {
  it.each(overlapping)('возвращает true: %s', (_, other) => {
    expect(intervalsOverlap(base, other)).toBe(true)
    expect(intervalsOverlap(other, base)).toBe(true)
  })

  it.each(nonOverlapping)('возвращает false: %s', (_, other) => {
    expect(intervalsOverlap(base, other)).toBe(false)
    expect(intervalsOverlap(other, base)).toBe(false)
  })
})

describe('isValidInterval', () => {
  it('validates interval ordering', () => {
    expect(isValidInterval(base)).toBe(true)
    expect(
      isValidInterval({
        start: '2030-01-10T12:00:00.000Z',
        end: '2030-01-10T10:00:00.000Z',
      }),
    ).toBe(false)
  })
})
