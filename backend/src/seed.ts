import './lib/env.js'
import { PrismaClient } from './generated/prisma/client.js'
import type { Prisma } from './generated/prisma/client.js'
import { hashPassword } from './lib/password.js'

const prisma = new PrismaClient()
const DEMO_EMAIL = 'maria@example.com'
const DEMO_NAME = 'Мария Петрова'
const DEMO_PASSWORD = 'room-assets'

function utcAt(daysFromNow: number, hour: number, minute: number): Date {
  const now = new Date()
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysFromNow, hour, minute, 0, 0),
  )
}

const ROOMS: Prisma.RoomCreateManyInput[] = [
  {
    code: '101',
    name: 'Лекционная аудитория',
    capacity: 120,
    equipment: ['projector', 'wifi', 'board'],
    status: 'available',
    note: 'Большая аудитория с проектором и доской',
  },
  {
    code: '102',
    name: 'Компьютерный класс',
    capacity: 30,
    equipment: ['computers', 'projector', 'board', 'wifi'],
    status: 'available',
    note: '30 рабочих мест с доступом в интернет',
  },
  {
    code: '201',
    name: 'Конференц-зал',
    capacity: 50,
    equipment: ['projector', 'microphone', 'wifi', 'video'],
    status: 'available',
    note: 'Подходит для лекций и видеоконференций',
  },
  {
    code: '202',
    name: 'Семинарская',
    capacity: 25,
    equipment: ['board', 'wifi', 'screen'],
    status: 'maintenance',
    note: 'Ремонт проектора до конца недели',
  },
  {
    code: '301',
    name: 'Коворкинг',
    capacity: 16,
    equipment: ['wifi', 'screen'],
    status: 'available',
    note: 'Компактное пространство для групповой работы',
  },
  {
    code: '305',
    name: 'Лаборатория сетей',
    capacity: 24,
    equipment: ['computers', 'projector', 'wifi'],
    status: 'booked',
    note: 'Оборудование для практикумов по сетям',
  },
  {
    code: '401',
    name: 'Актовый зал',
    capacity: 200,
    equipment: ['projector', 'microphone', 'screen'],
    status: 'available',
    note: 'Для мероприятий и открытых лекций',
  },
  {
    code: '105',
    name: 'Переговорная',
    capacity: 8,
    equipment: ['screen', 'video', 'wifi'],
    status: 'available',
    note: 'Небольшая переговорная комната',
  },
]

async function main() {
  await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { name: DEMO_NAME, passwordHash: hashPassword(DEMO_PASSWORD) },
    create: {
      email: DEMO_EMAIL,
      name: DEMO_NAME,
      passwordHash: hashPassword(DEMO_PASSWORD),
    },
  })
  console.log(`Seeded demo user ${DEMO_EMAIL}`)

  if ((await prisma.room.count()) === 0) {
    await prisma.room.createMany({ data: ROOMS, skipDuplicates: true })
    console.log(`Seeded ${ROOMS.length} rooms`)
  }

  if ((await prisma.booking.count()) === 0) {
    const rooms = await prisma.room.findMany()
    const byCode = new Map(rooms.map((room) => [room.code, room.id]))
    const roomId = (code: string) => {
      const id = byCode.get(code)
      if (!id) throw new Error(`Seed room ${code} not found`)
      return id
    }

    const bookings: Prisma.BookingCreateManyInput[] = [
      {
        title: 'Лекция по машинному обучению',
        roomId: roomId('201'),
        startsAt: utcAt(1, 10, 0),
        endsAt: utcAt(1, 12, 0),
        status: 'active',
        organizerName: 'Мария Петрова',
        participantsCount: 40,
        notes: 'Нужны проектор и микрофон',
      },
      {
        title: 'Семинар по базам данных',
        roomId: roomId('101'),
        startsAt: utcAt(1, 14, 0),
        endsAt: utcAt(1, 15, 30),
        status: 'active',
        organizerName: 'Иван Смирнов',
        participantsCount: 80,
        notes: 'Показ слайдов и практическая часть',
      },
      {
        title: 'Практикум по TypeScript',
        roomId: roomId('102'),
        startsAt: utcAt(2, 9, 0),
        endsAt: utcAt(2, 10, 30),
        status: 'active',
        organizerName: 'Алексей Козлов',
        participantsCount: 24,
        notes: 'Нужны компьютеры',
      },
      {
        title: 'Открытая лекция',
        roomId: roomId('401'),
        startsAt: utcAt(3, 16, 0),
        endsAt: utcAt(3, 18, 0),
        status: 'cancelled',
        organizerName: 'Ольга Иванова',
        participantsCount: 150,
        notes: 'Отменена организатором',
      },
    ]

    await prisma.booking.createMany({ data: bookings })
    console.log(`Seeded ${bookings.length} bookings`)
  }
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
