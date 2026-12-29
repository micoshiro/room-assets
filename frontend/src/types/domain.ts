export type RoomStatus = 'available' | 'booked' | 'maintenance'

export type BookingStatus = 'active' | 'cancelled'

export interface AuthUser {
  id: string
  email: string
  name: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}

export interface EquipmentOption {
  key: string
  label: string
}

export interface Room {
  id: string
  code: string
  name: string
  capacity: number
  equipment: string[]
  status: RoomStatus
  note?: string | null
  createdAt: string
  updatedAt: string
}

export interface RoomSummary {
  id: string
  code: string
  name: string
}

export interface Booking {
  id: string
  title: string
  roomId: string
  room: RoomSummary
  startsAt: string
  endsAt: string
  status: BookingStatus
  organizerName?: string | null
  participantsCount: number
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export interface RoomInput {
  code: string
  name: string
  capacity: number
  equipment: string[]
  status: RoomStatus
  note?: string
}

export interface RoomUpdateInput {
  name?: string
  capacity?: number
  equipment?: string[]
  status?: RoomStatus
  note?: string
}

export interface BookingInput {
  title: string
  roomId: string
  startsAt: string
  endsAt: string
  organizerName?: string
  participantsCount?: number
  notes?: string
}

export interface BookingUpdateInput extends Partial<BookingInput> {
  status?: BookingStatus
}

export interface AvailabilityInput {
  startsAt: string
  endsAt: string
  capacityMin?: number
  equipment?: string[]
}

export interface BookingConflict {
  id: string
  title: string
  startsAt: string
  endsAt: string
}

export interface ApiProblem {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errors?: string[]
  conflicts?: BookingConflict[]
}
