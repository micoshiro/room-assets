import type {
  AvailabilityInput,
  Booking,
  BookingInput,
  BookingStatus,
  BookingUpdateInput,
  Room,
} from '@/types/domain'
import { http } from './http'

export interface BookingsQuery {
  page?: number
  pageSize?: number
  q?: string
  roomId?: string
  status?: BookingStatus
  dateFrom?: string
  dateTo?: string
}

export interface BookingsResponse {
  items: Booking[]
  page: number
  pageSize: number
  total: number
}

interface RawBookingsResponse {
  items: Booking[]
  page: number
  page_size?: number
  pageSize?: number
  total: number
}

export function normalizeBookingsResponse(raw: RawBookingsResponse): BookingsResponse {
  return {
    items: raw.items,
    page: raw.page,
    pageSize: raw.pageSize ?? raw.page_size ?? 10,
    total: raw.total,
  }
}

function buildParams(query: BookingsQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: query.page ?? 1,
    page_size: query.pageSize ?? 10,
  }
  if (query.q?.trim()) params.q = query.q.trim()
  if (query.roomId) params.room_id = query.roomId
  if (query.status) params.status = query.status
  if (query.dateFrom) params.date_from = query.dateFrom
  if (query.dateTo) params.date_to = query.dateTo
  return params
}

export async function fetchBookings(query: BookingsQuery = {}): Promise<BookingsResponse> {
  const { data } = await http.get<RawBookingsResponse>('/bookings', { params: buildParams(query) })
  return normalizeBookingsResponse(data)
}

export async function fetchBooking(id: string): Promise<Booking> {
  const { data } = await http.get<Booking>(`/bookings/${id}`)
  return data
}

export async function createBooking(input: BookingInput): Promise<Booking> {
  const { data } = await http.post<Booking>('/bookings', input)
  return data
}

export async function updateBooking(id: string, input: BookingUpdateInput): Promise<Booking> {
  const { data } = await http.patch<Booking>(`/bookings/${id}`, input)
  return data
}

export async function deleteBooking(id: string): Promise<void> {
  await http.delete(`/bookings/${id}`)
}

export async function checkAvailability(input: AvailabilityInput): Promise<Room[]> {
  const { data } = await http.post<{ items: Room[] }>('/availability/check', input)
  return data.items
}
