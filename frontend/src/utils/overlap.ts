export interface TimeInterval {
  start: string | Date
  end: string | Date
}

function timestamp(value: string | Date): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime()
}

export function intervalsOverlap(a: TimeInterval, b: TimeInterval): boolean {
  const aStart = timestamp(a.start)
  const aEnd = timestamp(a.end)
  const bStart = timestamp(b.start)
  const bEnd = timestamp(b.end)
  return aStart < bEnd && bStart < aEnd
}

export function isValidInterval(interval: TimeInterval): boolean {
  const start = timestamp(interval.start)
  const end = timestamp(interval.end)
  return Number.isFinite(start) && Number.isFinite(end) && start < end
}
