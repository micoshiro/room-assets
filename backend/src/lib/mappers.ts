import type { Booking, Prisma, Room, User } from '../generated/prisma/client.js'
import type { BookingDto, RoomDto, UserDto } from '../types.js'

export const roomSummarySelect = {
  id: true,
  code: true,
  name: true,
} as const

export const bookingInclude = {
  room: { select: roomSummarySelect },
} as const

export type BookingWithRoom = Prisma.BookingGetPayload<{
  include: { room: { select: typeof roomSummarySelect } }
}>

export function toRoomDto(room: Room): RoomDto {
  return {
    id: room.id,
    code: room.code,
    name: room.name,
    capacity: room.capacity,
    equipment: room.equipment,
    status: room.status,
    note: room.note,
    createdAt: room.createdAt.toISOString(),
    updatedAt: room.updatedAt.toISOString(),
  }
}

export function toBookingDto(booking: BookingWithRoom): BookingDto {
  return {
    id: booking.id,
    title: booking.title,
    roomId: booking.roomId,
    room: booking.room,
    startsAt: booking.startsAt.toISOString(),
    endsAt: booking.endsAt.toISOString(),
    status: booking.status,
    organizerName: booking.organizerName,
    participantsCount: booking.participantsCount,
    notes: booking.notes,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
  }
}

export function toUserDto(user: Pick<User, 'id' | 'email' | 'name'>): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
  }
}

export type RoomRecord = Room
export type BookingRecord = Booking
