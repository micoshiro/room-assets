
import type { PrismaClient } from '../src/generated/prisma/client.js'
import { hashPassword } from '../src/lib/password.js'

type Room = {
  id: string
  code: string
  name: string
  capacity: number
  equipment: string[]
  status: 'available' | 'booked' | 'maintenance'
  note: string | null
  createdAt: Date
  updatedAt: Date
}

type Booking = {
  id: string
  title: string
  roomId: string
  startsAt: Date
  endsAt: Date
  status: 'active' | 'cancelled'
  organizerName: string | null
  participantsCount: number
  notes: string | null
  createdAt: Date
  updatedAt: Date
}

type User = {
  id: string
  email: string
  name: string | null
  passwordHash: string | null
  createdAt: Date
}

function toTime(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime()
}

function matchesComparison(actual: number, condition: any): boolean {
  if (condition instanceof Date || typeof condition === 'string') {
    return actual === toTime(condition)
  }
  if (condition && typeof condition === 'object') {
    if ('equals' in condition && actual !== toTime(condition.equals)) return false
    if ('lt' in condition && !(actual < toTime(condition.lt))) return false
    if ('lte' in condition && !(actual <= toTime(condition.lte))) return false
    if ('gt' in condition && !(actual > toTime(condition.gt))) return false
    if ('gte' in condition && !(actual >= toTime(condition.gte))) return false
    return true
  }
  return true
}

function matchesScalar(actual: unknown, condition: any): boolean {
  if (condition && typeof condition === 'object') {
    if ('not' in condition) return actual !== condition.not
    if ('equals' in condition) return actual === condition.equals
    if ('in' in condition && Array.isArray(condition.in)) return condition.in.includes(actual)
  }
  return actual === condition
}

function matchesString(actual: string | null | undefined, condition: any): boolean {
  if (condition === null || condition === undefined) return true
  if (typeof condition === 'string') return actual === condition
  if (typeof condition === 'object') {
    if ('not' in condition) return !matchesString(actual, condition.not)
    if ('contains' in condition) {
      if (actual === null || actual === undefined) return false
      const haystack = condition.mode === 'insensitive' ? actual.toLowerCase() : actual
      const needle = condition.mode === 'insensitive' ? String(condition.contains).toLowerCase() : condition.contains
      return haystack.includes(needle)
    }
    if ('equals' in condition) return matchesString(actual, condition.equals)
  }
  return true
}

export class FakePrisma {
  rooms: Room[] = []
  bookings: Booking[] = []
  users: User[] = []
  failHealth = false
  private nextRoomId = 1
  private nextBookingId = 1
  private nextUserId = 3

  constructor() {
    this.reset()
  }

  reset(): void {
    this.failHealth = false
    this.nextRoomId = 1
    this.nextBookingId = 1
    this.nextUserId = 3
    const now = new Date('2030-01-01T00:00:00.000Z')

    this.users = [
      {
        id: 'u-1',
        email: 'maria@example.com',
        name: 'Мария Петрова',
        passwordHash: hashPassword('room-assets'),
        createdAt: now,
      },
      {
        id: 'u-2',
        email: 'ivan@example.com',
        name: 'Иван Смирнов',
        passwordHash: null,
        createdAt: now,
      },
    ]

    this.rooms = [
      this.makeRoom('101', 'Лекционная аудитория', 120, ['projector', 'wifi', 'board'], 'available'),
      this.makeRoom('102', 'Компьютерный класс', 30, ['computers', 'projector', 'wifi'], 'available'),
      this.makeRoom('201', 'Конференц-зал', 50, ['projector', 'microphone', 'wifi'], 'available'),
      this.makeRoom('202', 'Семинарская', 25, ['board', 'wifi'], 'maintenance'),
      this.makeRoom('301', 'Коворкинг', 16, ['wifi', 'screen'], 'available'),
    ]

    this.bookings = [
      {
        id: 'booking-1',
        title: 'Лекция по машинному обучению',
        roomId: 'room-3',
        startsAt: new Date('2030-01-10T10:00:00.000Z'),
        endsAt: new Date('2030-01-10T12:00:00.000Z'),
        status: 'active',
        organizerName: 'Мария Петрова',
        participantsCount: 40,
        notes: null,
        createdAt: now,
        updatedAt: now,
      },
    ]
    this.nextBookingId = 2
  }

  private makeRoom(
    code: string,
    name: string,
    capacity: number,
    equipment: string[],
    status: Room['status'],
  ): Room {
    const now = new Date('2030-01-01T00:00:00.000Z')
    return {
      id: `room-${this.nextRoomId++}`,
      code,
      name,
      capacity,
      equipment,
      status,
      note: null,
      createdAt: now,
      updatedAt: now,
    }
  }

  private roomSummary(roomId: string) {
    const room = this.rooms.find((item) => item.id === roomId)
    if (!room) throw new Error(`Room ${roomId} not found`)
    return { id: room.id, code: room.code, name: room.name }
  }

  private withRoom(booking: Booking) {
    return { ...booking, room: this.roomSummary(booking.roomId) }
  }

  private matchesBooking(booking: Booking, where: any = {}): boolean {
    for (const [key, value] of Object.entries(where)) {
      if (key === 'AND') {
        if (!(value as any[]).every((sub) => this.matchesBooking(booking, sub))) return false
      } else if (key === 'OR') {
        if (!(value as any[]).some((sub) => this.matchesBooking(booking, sub))) return false
      } else if (key === 'id' || key === 'roomId' || key === 'status') {
        if (!matchesScalar(booking[key], value)) return false
      } else if (key === 'title' || key === 'organizerName' || key === 'notes') {
        if (!matchesString(booking[key], value)) return false
      } else if (key === 'startsAt') {
        if (!matchesComparison(booking.startsAt.getTime(), value)) return false
      } else if (key === 'endsAt') {
        if (!matchesComparison(booking.endsAt.getTime(), value)) return false
      } else {
        throw new Error(`Unsupported booking filter: ${key}`)
      }
    }
    return true
  }

  private matchesRoom(room: Room, where: any = {}): boolean {
    for (const [key, value] of Object.entries(where)) {
      if (key === 'AND') {
        if (!(value as any[]).every((sub) => this.matchesRoom(room, sub))) return false
      } else if (key === 'OR') {
        if (!(value as any[]).some((sub) => this.matchesRoom(room, sub))) return false
      } else if (key === 'id' || key === 'status') {
        if (!matchesScalar(room[key], value)) return false
      } else if (key === 'code' || key === 'name' || key === 'note') {
        if (!matchesString(room[key], value)) return false
      } else if (key === 'capacity') {
        if (!matchesComparison(room.capacity, value)) return false
      } else if (key === 'equipment') {
        if (value?.hasEvery && !(value.hasEvery as string[]).every((item) => room.equipment.includes(item))) {
          return false
        }
        if (value?.has && !room.equipment.includes(value.has)) return false
      } else if (key === 'bookings' && value?.none) {
        const exists = this.bookings.some(
          (booking) =>
            booking.roomId === room.id && this.matchesBooking(booking, value.none),
        )
        if (exists) return false
      } else {
        throw new Error(`Unsupported room filter: ${key}`)
      }
    }
    return true
  }

  private sort<T>(items: T[], orderBy: any): T[] {
    if (!orderBy || typeof orderBy !== 'object') return items
    const [field, direction] = Object.entries(orderBy)[0] ?? []
    if (!field) return items
    const mul = direction === 'desc' ? -1 : 1
    return [...items].sort((a, b) => {
      const av = (a as any)[field]
      const bv = (b as any)[field]
      if (av instanceof Date && bv instanceof Date) return (av.getTime() - bv.getTime()) * mul
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * mul
      return String(av).localeCompare(String(bv)) * mul
    })
  }

  user = {
    findMany: async (args: any = {}) => {
      const users = this.sort(this.users, args.orderBy)
      return args.select
        ? users.map((user) => ({
            id: user.id,
            email: user.email,
            name: user.name,
            ...(args.select.createdAt ? { createdAt: user.createdAt } : {}),
          }))
        : users
    },
    findUnique: async (args: any) => {
      const where = args.where ?? {}
      const user = this.users.find(
        (item) =>
          (where.email !== undefined && item.email === where.email) ||
          (where.id !== undefined && item.id === where.id),
      )
      return user ?? null
    },
    create: async (args: any) => {
      const data = args.data
      if (this.users.some((user) => user.email === data.email)) {
        const error = new Error('Unique constraint failed') as Error & { code?: string }
        error.code = 'P2002'
        throw error
      }
      const user: User = {
        id: `u-${this.nextUserId++}`,
        email: data.email,
        name: data.name ?? null,
        passwordHash: data.passwordHash ?? null,
        createdAt: new Date(),
      }
      this.users.push(user)
      return user
    },
  }

  room = {
    findUnique: async (args: any) => {
      const where = args.where ?? {}
      const room = this.rooms.find(
        (item) =>
          (where.id !== undefined && item.id === where.id) ||
          (where.code !== undefined && item.code === where.code),
      )
      return room ?? null
    },
    findMany: async (args: any = {}) => {
      let items = this.rooms.filter((room) => this.matchesRoom(room, args.where))
      items = this.sort(items, args.orderBy)
      if (typeof args.skip === 'number') items = items.slice(args.skip)
      if (typeof args.take === 'number') items = items.slice(0, args.take)
      return items
    },
    count: async (args: any = {}) =>
      this.rooms.filter((room) => this.matchesRoom(room, args.where)).length,
    create: async (args: any) => {
      const data = args.data
      if (this.rooms.some((room) => room.code === data.code)) {
        const error = new Error('Unique constraint failed') as Error & { code?: string }
        error.code = 'P2002'
        throw error
      }
      const now = new Date()
      const room: Room = {
        id: `room-${this.nextRoomId++}`,
        code: data.code,
        name: data.name,
        capacity: data.capacity,
        equipment: data.equipment ?? [],
        status: data.status ?? 'available',
        note: data.note ?? null,
        createdAt: now,
        updatedAt: now,
      }
      this.rooms.push(room)
      return room
    },
    update: async (args: any) => {
      const room = this.rooms.find((item) => item.id === args.where.id)
      if (!room) {
        const error = new Error('Record not found') as Error & { code?: string }
        error.code = 'P2025'
        throw error
      }
      Object.assign(room, args.data, { updatedAt: new Date() })

      return room
    },
    delete: async (args: any) => {
      const index = this.rooms.findIndex((item) => item.id === args.where.id)
      if (index < 0) {
        const error = new Error('Record not found') as Error & { code?: string }
        error.code = 'P2025'
        throw error
      }
      const [deleted] = this.rooms.splice(index, 1)
      return deleted
    },
  }

  booking = {
    findUnique: async (args: any) => {
      const booking = this.bookings.find((item) => item.id === args.where.id)
      return booking ? this.withRoom(booking) : null
    },
    findMany: async (args: any = {}) => {
      let items = this.bookings.filter((booking) => this.matchesBooking(booking, args.where))
      items = this.sort(items, args.orderBy)
      if (typeof args.skip === 'number') items = items.slice(args.skip)
      if (typeof args.take === 'number') items = items.slice(0, args.take)
      return items.map((booking) => this.withRoom(booking))
    },
    count: async (args: any = {}) =>
      this.bookings.filter((booking) => this.matchesBooking(booking, args.where)).length,
    create: async (args: any) => {
      const data = args.data
      const now = new Date()
      const booking: Booking = {
        id: `booking-${this.nextBookingId++}`,
        title: data.title,
        roomId: data.roomId,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        status: data.status ?? 'active',
        organizerName: data.organizerName ?? null,
        participantsCount: data.participantsCount ?? 1,
        notes: data.notes ?? null,
        createdAt: now,
        updatedAt: now,
      }
      this.bookings.push(booking)
      return this.withRoom(booking)
    },
    update: async (args: any) => {
      const booking = this.bookings.find((item) => item.id === args.where.id)
      if (!booking) {
        const error = new Error('Record not found') as Error & { code?: string }
        error.code = 'P2025'
        throw error
      }
      Object.assign(booking, args.data, { updatedAt: new Date() })
      return this.withRoom(booking)
    },
    delete: async (args: any) => {
      const index = this.bookings.findIndex((item) => item.id === args.where.id)
      if (index < 0) {
        const error = new Error('Record not found') as Error & { code?: string }
        error.code = 'P2025'
        throw error
      }
      const [deleted] = this.bookings.splice(index, 1)
      return deleted
    },
  }

  async $queryRaw(): Promise<unknown[]> {
    if (this.failHealth) throw new Error('Database unavailable')
    return []
  }

  async $disconnect(): Promise<void> {}

  async $transaction<T>(
    arg: ((tx: FakePrisma) => Promise<T>) | Promise<T>[],
    _options?: unknown,
  ): Promise<T | T[]> {
    if (typeof arg === 'function') return arg(this)
    return Promise.all(arg)
  }
}

export function asPrismaClient(fake: FakePrisma): PrismaClient {
  return fake as unknown as PrismaClient
}
