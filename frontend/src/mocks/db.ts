import { EQUIPMENT_OPTIONS } from '@/config/constants'
import type { Booking, EquipmentOption, Room } from '@/types/domain'

export interface MockUser {
  id: string
  name: string
  email: string
  password?: string
}

export interface MockDatabase {
  rooms: Room[]
  bookings: Booking[]
  users: MockUser[]
  equipment: EquipmentOption[]
  nextRoomId: number
  nextBookingId: number
  nextUserId: number
}

function localAt(daysFromNow: number, hour: number, minute: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysFromNow)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

function roomSummary(room: Room) {
  return { id: room.id, code: room.code, name: room.name }
}

function seedRooms(): Room[] {
  const now = new Date().toISOString()
  const base = { createdAt: now, updatedAt: now }
  return [
    {
      ...base,
      id: 'room-1',
      code: '101',
      name: 'Лекционная аудитория',
      capacity: 120,
      equipment: ['projector', 'wifi', 'board'],
      status: 'available',
      note: 'Большая аудитория с проектором и доской',
    },
    {
      ...base,
      id: 'room-2',
      code: '102',
      name: 'Компьютерный класс',
      capacity: 30,
      equipment: ['computers', 'projector', 'board', 'wifi'],
      status: 'available',
      note: '30 рабочих мест с доступом в интернет',
    },
    {
      ...base,
      id: 'room-3',
      code: '201',
      name: 'Конференц-зал',
      capacity: 50,
      equipment: ['projector', 'microphone', 'wifi', 'video'],
      status: 'available',
      note: 'Подходит для лекций и видеоконференций',
    },
    {
      ...base,
      id: 'room-4',
      code: '202',
      name: 'Семинарская',
      capacity: 25,
      equipment: ['board', 'wifi', 'screen'],
      status: 'maintenance',
      note: 'Ремонт проектора до конца недели',
    },
    {
      ...base,
      id: 'room-5',
      code: '301',
      name: 'Коворкинг',
      capacity: 16,
      equipment: ['wifi', 'screen'],
      status: 'available',
      note: 'Компактное пространство для групповой работы',
    },
    {
      ...base,
      id: 'room-6',
      code: '305',
      name: 'Лаборатория сетей',
      capacity: 24,
      equipment: ['computers', 'projector', 'wifi'],
      status: 'booked',
      note: 'Оборудование для практикумов по сетям',
    },
    {
      ...base,
      id: 'room-7',
      code: '401',
      name: 'Актовый зал',
      capacity: 200,
      equipment: ['projector', 'microphone', 'screen'],
      status: 'available',
      note: 'Для мероприятий и открытых лекций',
    },
    {
      ...base,
      id: 'room-8',
      code: '105',
      name: 'Переговорная',
      capacity: 8,
      equipment: ['screen', 'video', 'wifi'],
      status: 'available',
      note: 'Небольшая переговорная комната',
    },
  ]
}

function seedBookings(rooms: Room[]): Booking[] {
  const now = new Date().toISOString()
  const byId = (id: string) => {
    const room = rooms.find((item) => item.id === id)
    if (!room) throw new Error(`Mock room ${id} not found`)
    return room
  }
  const base = { createdAt: now, updatedAt: now }

  return [
    {
      ...base,
      id: 'booking-1',
      title: 'Лекция по машинному обучению',
      roomId: 'room-3',
      room: roomSummary(byId('room-3')),
      startsAt: localAt(1, 10, 0),
      endsAt: localAt(1, 12, 0),
      status: 'active',
      organizerName: 'Мария Петрова',
      participantsCount: 40,
      notes: 'Нужны проектор и микрофон',
    },
    {
      ...base,
      id: 'booking-2',
      title: 'Семинар по базам данных',
      roomId: 'room-1',
      room: roomSummary(byId('room-1')),
      startsAt: localAt(1, 14, 0),
      endsAt: localAt(1, 15, 30),
      status: 'active',
      organizerName: 'Иван Смирнов',
      participantsCount: 80,
      notes: 'Показ слайдов и практическая часть',
    },
    {
      ...base,
      id: 'booking-3',
      title: 'Практикум по TypeScript',
      roomId: 'room-2',
      room: roomSummary(byId('room-2')),
      startsAt: localAt(2, 9, 0),
      endsAt: localAt(2, 10, 30),
      status: 'active',
      organizerName: 'Алексей Козлов',
      participantsCount: 24,
      notes: 'Нужны компьютеры',
    },
    {
      ...base,
      id: 'booking-4',
      title: 'Открытая лекция',
      roomId: 'room-7',
      room: roomSummary(byId('room-7')),
      startsAt: localAt(3, 16, 0),
      endsAt: localAt(3, 18, 0),
      status: 'cancelled',
      organizerName: 'Ольга Иванова',
      participantsCount: 150,
      notes: 'Отменена организатором',
    },
  ]
}

export function createMockDatabase(): MockDatabase {
  const rooms = seedRooms()
  return {
    rooms,
    bookings: seedBookings(rooms),
    users: [
      {
        id: 'u-1',
        name: 'Мария Петрова',
        email: 'maria@example.com',
        password: 'room-assets',
      },
      { id: 'u-2', name: 'Иван Смирнов', email: 'ivan@example.com' },
      { id: 'u-3', name: 'Алексей Козлов', email: 'alexey@example.com' },
    ],
    equipment: EQUIPMENT_OPTIONS.map((item) => ({ ...item })),
    nextRoomId: 9,
    nextBookingId: 5,
    nextUserId: 4,
  }
}

export function resetMockDatabase(db: MockDatabase): void {
  const fresh = createMockDatabase()
  db.rooms = fresh.rooms
  db.bookings = fresh.bookings
  db.users = fresh.users
  db.equipment = fresh.equipment
  db.nextRoomId = fresh.nextRoomId
  db.nextBookingId = fresh.nextBookingId
  db.nextUserId = fresh.nextUserId
}

export const mockDb = createMockDatabase()

export function roomSummaryFor(room: Room) {
  return roomSummary(room)
}
