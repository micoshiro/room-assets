import { describe, expect, it } from 'vitest'
import { intervalsOverlap, isValidInterval } from './overlap'

describe('intervalsOverlap', () => {
  const base = {
    start: '2030-01-10T10:00:00.000Z',
    end: '2030-01-10T12:00:00.000Z',
  }

  it('detects a partial overlap', () => {
    expect(
      intervalsOverlap(base, {
        start: '2030-01-10T11:00:00.000Z',
        end: '2030-01-10T13:00:00.000Z',
      }),
    ).toBe(true)
  })

  it('detects containment in both directions', () => {
    expect(
      intervalsOverlap(base, {
        start: '2030-01-10T10:30:00.000Z',
        end: '2030-01-10T11:30:00.000Z',
      }),
    ).toBe(true)
    expect(
      intervalsOverlap(
        { start: '2030-01-10T10:30:00.000Z', end: '2030-01-10T11:30:00.000Z' },
        base,
      ),
    ).toBe(true)
  })

  it('does not treat adjacent intervals as a conflict', () => {
    expect(
      intervalsOverlap(base, {
        start: '2030-01-10T12:00:00.000Z',
        end: '2030-01-10T13:00:00.000Z',
      }),
    ).toBe(false)
    expect(
      intervalsOverlap(base, {
        start: '2030-01-10T09:00:00.000Z',
        end: '2030-01-10T10:00:00.000Z',
      }),
    ).toBe(false)
  })

  it('does not treat a gap as a conflict', () => {
    expect(
      intervalsOverlap(base, {
        start: '2030-01-10T13:00:00.000Z',
        end: '2030-01-10T14:00:00.000Z',
      }),
    ).toBe(false)
  })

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
