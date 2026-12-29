import { http as msw, HttpResponse } from 'msw'
import type { Booking, BookingStatus, EquipmentOption, Room, RoomStatus } from '@/types/domain'
import { intervalsOverlap } from '@/utils/overlap'
import { mockDb, roomSummaryFor, type MockDatabase } from './db'

const ROOM_STATUSES: RoomStatus[] = ['available', 'booked', 'maintenance']
const BOOKING_STATUSES: BookingStatus[] = ['active', 'cancelled']

function isRoomStatus(value: unknown): value is RoomStatus {
  return typeof value === 'string' && ROOM_STATUSES.includes(value as RoomStatus)
}

function isBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === 'string' && BOOKING_STATUSES.includes(value as BookingStatus)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}

function problem(
  status: number,
  title: string,
  detail: string,
  extra: Record<string, unknown> = {},
) {
  return HttpResponse.json(
    { type: 'about:blank', title, status, detail, ...extra },
    { status },
  )
}

async function readJson<T>(request: Request): Promise<{ data: T } | { response: Response }> {
  try {
    return { data: (await request.json()) as T }
  } catch {
    return { response: problem(400, 'Bad Request', 'Некорректный JSON в теле запроса') }
  }
}

function paginate<T>(items: T[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize
  return items.slice(start, start + pageSize)
}

function getPagination(searchParams: URLSearchParams) {
  const pageRaw = Number(searchParams.get('page') ?? '1')
  const sizeRaw = Number(searchParams.get('page_size') ?? '10')
  const page = Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1
  const pageSize = Number.isFinite(sizeRaw) ? Math.min(100, Math.max(1, Math.floor(sizeRaw))) : 10
  return { page, pageSize }
}

function bookingConflicts(
  db: MockDatabase,
  roomId: string,
  start: Date,
  end: Date,
  excludeId?: string,
) {
  return db.bookings.filter(
    (booking) =>
      booking.roomId === roomId &&
      booking.status === 'active' &&
      booking.id !== excludeId &&
      intervalsOverlap(
        { start: booking.startsAt, end: booking.endsAt },
        { start: start, end: end },
      ),
  )
}

interface RoomCreateBody {
  code?: unknown
  name?: unknown
  capacity?: unknown
  equipment?: unknown
  status?: unknown
  note?: unknown
}

interface RoomUpdateBody {
  name?: unknown
  capacity?: unknown
  equipment?: unknown
  status?: unknown
  note?: unknown
}

interface BookingCreateBody {
  title?: unknown
  roomId?: unknown
  startsAt?: unknown
  endsAt?: unknown
  organizerName?: unknown
  participantsCount?: unknown
  notes?: unknown
}

interface BookingUpdateBody extends BookingCreateBody {
  status?: unknown
}

interface AvailabilityBody {
  startsAt?: unknown
  endsAt?: unknown
  capacityMin?: unknown
  equipment?: unknown
}

interface AuthLoginBody {
  email?: unknown
  password?: unknown
}

interface AuthRegisterBody extends AuthLoginBody {
  name?: unknown
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function publicUser(user: { id: string; email: string; name: string }) {
  return { id: user.id, email: user.email, name: user.name }
}

export function createHandlers(db: MockDatabase) {
  return [
    msw.get('/api/health', () => HttpResponse.json({ ok: true })),

    msw.get('/api/users', () => HttpResponse.json(db.users.map(publicUser))),

    msw.post('/api/auth/login', async ({ request }) => {
      const parsed = await readJson<AuthLoginBody>(request)
      if ('response' in parsed) return parsed.response
      const data = parsed.data

      if (!isNonEmptyString(data.email) || typeof data.password !== 'string' || !data.password) {
        return problem(400, 'Bad Request', 'Укажите email и пароль')
      }

      const email = normalizeEmail(data.email)
      const user = db.users.find((item) => normalizeEmail(item.email) === email)
      if (!user || !user.password || user.password !== data.password) {
        return problem(401, 'Unauthorized', 'Неверный email или пароль')
      }

      return HttpResponse.json(publicUser(user))
    }),

    msw.post('/api/auth/register', async ({ request }) => {
      const parsed = await readJson<AuthRegisterBody>(request)
      if ('response' in parsed) return parsed.response
      const data = parsed.data

      if (!isNonEmptyString(data.name)) {
        return problem(400, 'Bad Request', 'Укажите имя')
      }
      if (typeof data.email !== 'string' || !isEmail(normalizeEmail(data.email))) {
        return problem(400, 'Bad Request', 'Укажите корректный email')
      }
      if (typeof data.password !== 'string' || data.password.length < 6) {
        return problem(400, 'Bad Request', 'Пароль должен содержать минимум 6 символов')
      }

      const email = normalizeEmail(data.email)
      if (db.users.some((item) => normalizeEmail(item.email) === email)) {
        return problem(409, 'Conflict', 'Пользователь с таким email уже существует')
      }

      const user = {
        id: `u-${db.nextUserId++}`,
        name: data.name.trim(),
        email,
        password: data.password,
      }
      db.users.push(user)
      return HttpResponse.json(publicUser(user), { status: 201 })
    }),

    msw.get('/api/equipment', () => HttpResponse.json<EquipmentOption[]>(db.equipment)),

    msw.get('/api/rooms', ({ request }) => {
      const url = new URL(request.url)
      const { page, pageSize } = getPagination(url.searchParams)
      const q = url.searchParams.get('q')?.trim().toLowerCase() ?? ''
      const statusParam = url.searchParams.get('status')
      const capacityMinRaw = url.searchParams.get('capacity_min')
      const equipmentParam = url.searchParams.get('equipment')

      if (statusParam && !isRoomStatus(statusParam)) {
        return problem(400, 'Bad Request', 'Некорректный фильтр статуса')
      }
      if (capacityMinRaw && (!Number.isFinite(Number(capacityMinRaw)) || Number(capacityMinRaw) < 0)) {
        return problem(400, 'Bad Request', 'Некорректный фильтр вместимости')
      }

      const equipmentFilter = equipmentParam
        ? equipmentParam.split(',').map((item) => item.trim()).filter(Boolean)
        : []
      const capacityMin = capacityMinRaw ? Number(capacityMinRaw) : 0

      const filtered = db.rooms
        .filter((room) => {
          if (q) {
            const haystack = `${room.code} ${room.name} ${room.note ?? ''}`.toLowerCase()
            if (!haystack.includes(q)) return false
          }
          if (statusParam && room.status !== statusParam) return false
          if (room.capacity < capacityMin) return false
          if (equipmentFilter.some((key) => !room.equipment.includes(key))) return false
          return true
        })
        .sort((a, b) => a.code.localeCompare(b.code, 'ru', { numeric: true }))

      return HttpResponse.json({
        items: paginate(filtered, page, pageSize),
        page,
        page_size: pageSize,
        total: filtered.length,
      })
    }),

    msw.get('/api/rooms/:id', ({ params }) => {
      const id = String(params.id)
      const room = db.rooms.find((item) => item.id === id)
      if (!room) return problem(404, 'Not Found', `Аудитория ${id} не найдена`)
      return HttpResponse.json(room)
    }),

    msw.post('/api/rooms', async ({ request }) => {
      const parsed = await readJson<RoomCreateBody>(request)
      if ('response' in parsed) return parsed.response
      const data = parsed.data

      if (!isNonEmptyString(data.code)) {
        return problem(400, 'Bad Request', 'Укажите номер аудитории')
      }
      if (!isNonEmptyString(data.name)) {
        return problem(400, 'Bad Request', 'Укажите название аудитории')
      }
      if (!isNonNegativeInteger(data.capacity)) {
        return problem(400, 'Bad Request', 'Вместимость должна быть целым числом не меньше 0')
      }
      if (data.equipment !== undefined && !isStringArray(data.equipment)) {
        return problem(400, 'Bad Request', 'Оборудование должно быть массивом строк')
      }
      if (data.status !== undefined && !isRoomStatus(data.status)) {
        return problem(400, 'Bad Request', 'Некорректный статус аудитории')
      }
      if (data.note !== undefined && typeof data.note !== 'string') {
        return problem(400, 'Bad Request', 'Примечание должно быть строкой')
      }
      const code = data.code.trim()
      if (db.rooms.some((room) => room.code === code)) {
        return problem(409, 'Conflict', `Аудитория с номером ${code} уже существует`)
      }

      const now = new Date().toISOString()
      const room: Room = {
        id: `room-${db.nextRoomId++}`,
        code,
        name: data.name.trim(),
        capacity: data.capacity,
        equipment: data.equipment ?? [],
        status: data.status ?? 'available',
        note: typeof data.note === 'string' ? data.note.trim() || null : null,
        createdAt: now,
        updatedAt: now,
      }
      db.rooms.push(room)
      return HttpResponse.json(room, { status: 201 })
    }),

    msw.patch('/api/rooms/:id', async ({ request, params }) => {
      const id = String(params.id)
      const room = db.rooms.find((item) => item.id === id)
      if (!room) return problem(404, 'Not Found', `Аудитория ${id} не найдена`)
      const parsed = await readJson<RoomUpdateBody>(request)
      if ('response' in parsed) return parsed.response
      const data = parsed.data

      if (data.name !== undefined && !isNonEmptyString(data.name)) {
        return problem(400, 'Bad Request', 'Название не может быть пустым')
      }
      if (data.capacity !== undefined && !isNonNegativeInteger(data.capacity)) {
        return problem(400, 'Bad Request', 'Вместимость должна быть целым числом не меньше 0')
      }
      if (data.equipment !== undefined && !isStringArray(data.equipment)) {
        return problem(400, 'Bad Request', 'Оборудование должно быть массивом строк')
      }
      if (data.status !== undefined && !isRoomStatus(data.status)) {
        return problem(400, 'Bad Request', 'Некорректный статус аудитории')
      }
      if (data.note !== undefined && typeof data.note !== 'string') {
        return problem(400, 'Bad Request', 'Примечание должно быть строкой')
      }

      if (data.name !== undefined) room.name = data.name.trim()
      if (data.capacity !== undefined) room.capacity = data.capacity
      if (data.equipment !== undefined) room.equipment = data.equipment
      if (data.status !== undefined) room.status = data.status
      if (data.note !== undefined) room.note = data.note.trim() || null
      room.updatedAt = new Date().toISOString()

      db.bookings = db.bookings.map((booking) =>
        booking.roomId === room.id ? { ...booking, room: roomSummaryFor(room) } : booking,
      )

      return HttpResponse.json(room)
    }),

    msw.delete('/api/rooms/:id', ({ params }) => {
      const id = String(params.id)
      const roomIndex = db.rooms.findIndex((item) => item.id === id)
      if (roomIndex < 0) return problem(404, 'Not Found', `Аудитория ${id} не найдена`)
      if (db.bookings.some((booking) => booking.roomId === id)) {
        return problem(
          409,
          'Conflict',
          'Нельзя удалить аудиторию, у которой есть бронирования',
        )
      }
      db.rooms.splice(roomIndex, 1)
      return new HttpResponse(null, { status: 204 })
    }),

    msw.get('/api/bookings', ({ request }) => {
      const url = new URL(request.url)
      const { page, pageSize } = getPagination(url.searchParams)
      const q = url.searchParams.get('q')?.trim().toLowerCase() ?? ''
      const roomId = url.searchParams.get('room_id') ?? ''
      const statusParam = url.searchParams.get('status')
      const dateFromRaw = url.searchParams.get('date_from')
      const dateToRaw = url.searchParams.get('date_to')

      if (statusParam && !isBookingStatus(statusParam)) {
        return problem(400, 'Bad Request', 'Некорректный фильтр статуса')
      }
      const dateFrom = dateFromRaw ? parseDate(dateFromRaw) : null
      const dateTo = dateToRaw ? parseDate(dateToRaw) : null
      if (dateFromRaw && !dateFrom) return problem(400, 'Bad Request', 'Некорректная дата начала')
      if (dateToRaw && !dateTo) return problem(400, 'Bad Request', 'Некорректная дата окончания')

      const filtered = db.bookings
        .filter((booking) => {
          if (roomId && booking.roomId !== roomId) return false
          if (statusParam && booking.status !== statusParam) return false
          if (q) {
            const haystack =
              `${booking.title} ${booking.organizerName ?? ''} ${booking.notes ?? ''}`.toLowerCase()
            if (!haystack.includes(q)) return false
          }
          if (dateFrom) {
            if (new Date(booking.endsAt).getTime() <= dateFrom.getTime()) return false
          }
          if (dateTo) {
            if (new Date(booking.startsAt).getTime() >= dateTo.getTime()) return false
          }
          return true
        })
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())

      return HttpResponse.json({
        items: paginate(filtered, page, pageSize),
        page,
        page_size: pageSize,
        total: filtered.length,
      })
    }),

    msw.get('/api/bookings/:id', ({ params }) => {
      const id = String(params.id)
      const booking = db.bookings.find((item) => item.id === id)
      if (!booking) return problem(404, 'Not Found', `Бронирование ${id} не найдено`)
      return HttpResponse.json(booking)
    }),

    msw.post('/api/bookings', async ({ request }) => {
      const parsed = await readJson<BookingCreateBody>(request)
      if ('response' in parsed) return parsed.response
      const data = parsed.data

      if (!isNonEmptyString(data.title)) {
        return problem(400, 'Bad Request', 'Укажите название бронирования')
      }
      if (!isNonEmptyString(data.roomId)) {
        return problem(400, 'Bad Request', 'Выберите аудиторию')
      }
      const start = parseDate(data.startsAt)
      const end = parseDate(data.endsAt)
      if (!start || !end) {
        return problem(400, 'Bad Request', 'Укажите корректные дату и время начала и окончания')
      }
      if (start.getTime() >= end.getTime()) {
        return problem(400, 'Bad Request', 'Окончание должно быть позже начала')
      }
      if (
        data.participantsCount !== undefined &&
        !isNonNegativeInteger(data.participantsCount)
      ) {
        return problem(400, 'Bad Request', 'Количество участников должно быть неотрицательным целым числом')
      }
      if (data.notes !== undefined && typeof data.notes !== 'string') {
        return problem(400, 'Bad Request', 'Комментарий должен быть строкой')
      }

      const room = db.rooms.find((item) => item.id === data.roomId)
      if (!room) return problem(400, 'Bad Request', 'Выбранная аудитория не найдена')
      if (room.status === 'maintenance') {
        return problem(409, 'Conflict', `Аудитория ${room.code} находится на обслуживании`)
      }

      const conflicts = bookingConflicts(db, room.id, start, end)
      if (conflicts.length) {
        return problem(
          409,
          'Conflict',
          'Интервал пересекается с существующей бронью',
          {
            conflicts: conflicts.map((booking) => ({
              id: booking.id,
              title: booking.title,
              startsAt: booking.startsAt,
              endsAt: booking.endsAt,
            })),
          },
        )
      }

      const now = new Date().toISOString()
      const booking: Booking = {
        id: `booking-${db.nextBookingId++}`,
        title: data.title.trim(),
        roomId: room.id,
        room: roomSummaryFor(room),
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        status: 'active',
        organizerName:
          typeof data.organizerName === 'string' ? data.organizerName.trim() || null : null,
        participantsCount: data.participantsCount ?? 1,
        notes: typeof data.notes === 'string' ? data.notes.trim() || null : null,
        createdAt: now,
        updatedAt: now,
      }
      db.bookings.push(booking)
      return HttpResponse.json(booking, { status: 201 })
    }),

    msw.patch('/api/bookings/:id', async ({ request, params }) => {
      const id = String(params.id)
      const booking = db.bookings.find((item) => item.id === id)
      if (!booking) return problem(404, 'Not Found', `Бронирование ${id} не найдено`)
      const parsed = await readJson<BookingUpdateBody>(request)
      if ('response' in parsed) return parsed.response
      const data = parsed.data

      if (data.title !== undefined && !isNonEmptyString(data.title)) {
        return problem(400, 'Bad Request', 'Название бронирования не может быть пустым')
      }
      if (data.roomId !== undefined && !isNonEmptyString(data.roomId)) {
        return problem(400, 'Bad Request', 'Выберите аудиторию')
      }
      if (data.status !== undefined && !isBookingStatus(data.status)) {
        return problem(400, 'Bad Request', 'Некорректный статус бронирования')
      }
      if (
        data.participantsCount !== undefined &&
        !isNonNegativeInteger(data.participantsCount)
      ) {
        return problem(400, 'Bad Request', 'Количество участников должно быть неотрицательным целым числом')
      }
      if (data.organizerName !== undefined && typeof data.organizerName !== 'string') {
        return problem(400, 'Bad Request', 'Организатор должен быть строкой')
      }
      if (data.notes !== undefined && typeof data.notes !== 'string') {
        return problem(400, 'Bad Request', 'Комментарий должен быть строкой')
      }

      const nextStart = data.startsAt !== undefined ? parseDate(data.startsAt) : new Date(booking.startsAt)
      const nextEnd = data.endsAt !== undefined ? parseDate(data.endsAt) : new Date(booking.endsAt)
      if (!nextStart || !nextEnd) {
        return problem(400, 'Bad Request', 'Укажите корректные дату и время')
      }
      if (nextStart.getTime() >= nextEnd.getTime()) {
        return problem(400, 'Bad Request', 'Окончание должно быть позже начала')
      }

      const nextRoomId = data.roomId ?? booking.roomId
      const nextRoom = db.rooms.find((item) => item.id === nextRoomId)
      if (!nextRoom) return problem(400, 'Bad Request', 'Выбранная аудитория не найдена')

      const nextStatus = data.status ?? booking.status
      if (nextStatus === 'active') {
        if (nextRoom.status === 'maintenance') {
          return problem(409, 'Conflict', `Аудитория ${nextRoom.code} находится на обслуживании`)
        }
        const conflicts = bookingConflicts(db, nextRoomId, nextStart, nextEnd, booking.id)
        if (conflicts.length) {
          return problem(
            409,
            'Conflict',
            'Интервал пересекается с существующей бронью',
            {
              conflicts: conflicts.map((item) => ({
                id: item.id,
                title: item.title,
                startsAt: item.startsAt,
                endsAt: item.endsAt,
              })),
            },
          )
        }
      }

      if (data.title !== undefined) booking.title = data.title.trim()
      booking.roomId = nextRoomId
      booking.room = roomSummaryFor(nextRoom)
      booking.startsAt = nextStart.toISOString()
      booking.endsAt = nextEnd.toISOString()
      booking.status = nextStatus
      if (data.participantsCount !== undefined) booking.participantsCount = data.participantsCount
      if (data.organizerName !== undefined) {
        booking.organizerName = data.organizerName.trim() || null
      }
      if (data.notes !== undefined) booking.notes = data.notes.trim() || null
      booking.updatedAt = new Date().toISOString()

      return HttpResponse.json(booking)
    }),

    msw.delete('/api/bookings/:id', ({ params }) => {
      const id = String(params.id)
      const index = db.bookings.findIndex((item) => item.id === id)
      if (index < 0) return problem(404, 'Not Found', `Бронирование ${id} не найдено`)
      db.bookings.splice(index, 1)
      return new HttpResponse(null, { status: 204 })
    }),

    msw.post('/api/availability/check', async ({ request }) => {
      const parsed = await readJson<AvailabilityBody>(request)
      if ('response' in parsed) return parsed.response
      const data = parsed.data

      const start = parseDate(data.startsAt)
      const end = parseDate(data.endsAt)
      if (!start || !end) {
        return problem(400, 'Bad Request', 'Укажите корректные дату и время начала и окончания')
      }
      if (start.getTime() >= end.getTime()) {
        return problem(400, 'Bad Request', 'Окончание должно быть позже начала')
      }
      if (data.capacityMin !== undefined && !isNonNegativeInteger(data.capacityMin)) {
        return problem(400, 'Bad Request', 'Некорректная вместимость')
      }
      if (data.equipment !== undefined && !isStringArray(data.equipment)) {
        return problem(400, 'Bad Request', 'Оборудование должно быть массивом строк')
      }

      const capacityMin = typeof data.capacityMin === 'number' ? data.capacityMin : 0
      const equipment = data.equipment ?? []

      const available = db.rooms
        .filter((room) => {
          if (room.status === 'maintenance') return false
          if (room.capacity < capacityMin) return false
          if (equipment.some((key) => !room.equipment.includes(key))) return false
          return bookingConflicts(db, room.id, start, end).length === 0
        })
        .sort((a, b) => a.capacity - b.capacity)

      return HttpResponse.json({ items: available })
    }),
  ]
}

export const handlers = createHandlers(mockDb)
