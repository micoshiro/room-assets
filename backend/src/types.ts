import { Type as T, type Static } from '@sinclair/typebox'

export const RoomStatusSchema = T.Union([
  T.Literal('available'),
  T.Literal('booked'),
  T.Literal('maintenance'),
])
export type RoomStatusDto = Static<typeof RoomStatusSchema>

export const BookingStatusSchema = T.Union([
  T.Literal('active'),
  T.Literal('cancelled'),
])
export type BookingStatusDto = Static<typeof BookingStatusSchema>

export const ProblemDetailsSchema = T.Object({
  type: T.Optional(T.String({ description: 'URI с описанием типа ошибки' })),
  title: T.Optional(T.String({ description: 'Краткое название ошибки' })),
  status: T.Optional(T.Integer({ minimum: 100, maximum: 599 })),
  detail: T.Optional(T.String({ description: 'Подробности ошибки' })),
  instance: T.Optional(T.String({ description: 'URI запроса' })),
  errors: T.Optional(T.Array(T.String(), { description: 'Ошибки валидации' })),
  conflicts: T.Optional(
    T.Array(
      T.Object({
        id: T.String(),
        title: T.String(),
        startsAt: T.String({ format: 'date-time' }),
        endsAt: T.String({ format: 'date-time' }),
      }),
    ),
  ),
})
export type ProblemDetailsDto = Static<typeof ProblemDetailsSchema>

export const problemContent = {
  'application/problem+json': { schema: ProblemDetailsSchema },
} as const

export function problemResponse(description: string) {
  return { description, content: problemContent }
}

export const HealthSchema = T.Object({
  ok: T.Boolean({ description: 'Сервис и база данных доступны' }),
})
export type HealthDto = Static<typeof HealthSchema>

export const UserSchema = T.Object({
  id: T.String(),
  email: T.String({ format: 'email' }),
  name: T.Union([T.String(), T.Null()]),
})
export type UserDto = Static<typeof UserSchema>

export const AuthLoginSchema = T.Object({
  email: T.String({ format: 'email', maxLength: 254 }),
  password: T.String({ minLength: 1, maxLength: 128 }),
})
export type AuthLoginDto = Static<typeof AuthLoginSchema>

export const AuthRegisterSchema = T.Object({
  name: T.String({ minLength: 1, maxLength: 160 }),
  email: T.String({ format: 'email', maxLength: 254 }),
  password: T.String({ minLength: 6, maxLength: 128 }),
})
export type AuthRegisterDto = Static<typeof AuthRegisterSchema>

export const EquipmentItemSchema = T.Object({
  key: T.String(),
  label: T.String(),
})
export type EquipmentItemDto = Static<typeof EquipmentItemSchema>

export const RoomSchema = T.Object({
  id: T.String(),
  code: T.String(),
  name: T.String(),
  capacity: T.Integer({ minimum: 0 }),
  equipment: T.Array(T.String()),
  status: RoomStatusSchema,
  note: T.Union([T.String(), T.Null()]),
  createdAt: T.String({ format: 'date-time' }),
  updatedAt: T.String({ format: 'date-time' }),
})
export type RoomDto = Static<typeof RoomSchema>

export const RoomCreateSchema = T.Object({
  code: T.String({ minLength: 1, maxLength: 40 }),
  name: T.String({ minLength: 1, maxLength: 160 }),
  capacity: T.Integer({ minimum: 0, maximum: 100_000 }),
  equipment: T.Optional(T.Array(T.String())),
  status: T.Optional(RoomStatusSchema),
  note: T.Optional(T.String({ maxLength: 1000 })),
})
export type RoomCreateDto = Static<typeof RoomCreateSchema>

export const RoomUpdateSchema = T.Object({
  name: T.Optional(T.String({ minLength: 1, maxLength: 160 })),
  capacity: T.Optional(T.Integer({ minimum: 0, maximum: 100_000 })),
  equipment: T.Optional(T.Array(T.String())),
  status: T.Optional(RoomStatusSchema),
  note: T.Optional(T.String({ maxLength: 1000 })),
})
export type RoomUpdateDto = Static<typeof RoomUpdateSchema>

export const RoomParamsSchema = T.Object({
  id: T.String({ minLength: 1 }),
})

export const BookingParamsSchema = T.Object({
  id: T.String({ minLength: 1 }),
})

export const RoomSummarySchema = T.Object({
  id: T.String(),
  code: T.String(),
  name: T.String(),
})

export const BookingSchema = T.Object({
  id: T.String(),
  title: T.String(),
  roomId: T.String(),
  room: RoomSummarySchema,
  startsAt: T.String({ format: 'date-time' }),
  endsAt: T.String({ format: 'date-time' }),
  status: BookingStatusSchema,
  organizerName: T.Union([T.String(), T.Null()]),
  participantsCount: T.Integer({ minimum: 0 }),
  notes: T.Union([T.String(), T.Null()]),
  createdAt: T.String({ format: 'date-time' }),
  updatedAt: T.String({ format: 'date-time' }),
})
export type BookingDto = Static<typeof BookingSchema>

export const BookingCreateSchema = T.Object({
  title: T.String({ minLength: 1, maxLength: 200 }),
  roomId: T.String({ minLength: 1 }),
  startsAt: T.String({ format: 'date-time' }),
  endsAt: T.String({ format: 'date-time' }),
  organizerName: T.Optional(T.String({ maxLength: 200 })),
  participantsCount: T.Optional(T.Integer({ minimum: 0, maximum: 100_000 })),
  notes: T.Optional(T.String({ maxLength: 2000 })),
})
export type BookingCreateDto = Static<typeof BookingCreateSchema>

export const BookingUpdateSchema = T.Object({
  title: T.Optional(T.String({ minLength: 1, maxLength: 200 })),
  roomId: T.Optional(T.String({ minLength: 1 })),
  startsAt: T.Optional(T.String({ format: 'date-time' })),
  endsAt: T.Optional(T.String({ format: 'date-time' })),
  status: T.Optional(BookingStatusSchema),
  organizerName: T.Optional(T.String({ maxLength: 200 })),
  participantsCount: T.Optional(T.Integer({ minimum: 0, maximum: 100_000 })),
  notes: T.Optional(T.String({ maxLength: 2000 })),
})
export type BookingUpdateDto = Static<typeof BookingUpdateSchema>

export const RoomsQuerySchema = T.Object({
  page: T.Optional(T.Integer({ minimum: 1, default: 1 })),
  page_size: T.Optional(T.Integer({ minimum: 1, maximum: 200, default: 10 })),
  q: T.Optional(T.String({ maxLength: 200 })),
  status: T.Optional(RoomStatusSchema),
  capacity_min: T.Optional(T.Integer({ minimum: 0 })),

  equipment: T.Optional(T.String({ maxLength: 1000 })),
})
export type RoomsQueryDto = Static<typeof RoomsQuerySchema>

export const BookingsQuerySchema = T.Object({
  page: T.Optional(T.Integer({ minimum: 1, default: 1 })),
  page_size: T.Optional(T.Integer({ minimum: 1, maximum: 200, default: 10 })),
  q: T.Optional(T.String({ maxLength: 200 })),
  room_id: T.Optional(T.String()),
  status: T.Optional(BookingStatusSchema),
  date_from: T.Optional(T.String({ format: 'date-time' })),
  date_to: T.Optional(T.String({ format: 'date-time' })),
})
export type BookingsQueryDto = Static<typeof BookingsQuerySchema>

export const AvailabilityBodySchema = T.Object({
  startsAt: T.String({ format: 'date-time' }),
  endsAt: T.String({ format: 'date-time' }),
  capacityMin: T.Optional(T.Integer({ minimum: 0, maximum: 100_000 })),
  equipment: T.Optional(T.Array(T.String())),
})
export type AvailabilityBodyDto = Static<typeof AvailabilityBodySchema>

export const RoomsResponseSchema = T.Object({
  items: T.Array(RoomSchema),
  page: T.Integer(),
  page_size: T.Integer(),
  total: T.Integer(),
})
export type RoomsResponseDto = Static<typeof RoomsResponseSchema>

export const BookingsResponseSchema = T.Object({
  items: T.Array(BookingSchema),
  page: T.Integer(),
  page_size: T.Integer(),
  total: T.Integer(),
})
export type BookingsResponseDto = Static<typeof BookingsResponseSchema>

export const AvailabilityResponseSchema = T.Object({
  items: T.Array(RoomSchema),
})
export type AvailabilityResponseDto = Static<typeof AvailabilityResponseSchema>
