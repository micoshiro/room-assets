import type {
  EquipmentOption,
  Room,
  RoomInput,
  RoomStatus,
  RoomUpdateInput,
} from '@/types/domain'
import { http } from './http'

export interface RoomsQuery {
  page?: number
  pageSize?: number
  q?: string
  status?: RoomStatus
  capacityMin?: number
  equipment?: string[]
}

export interface RoomsResponse {
  items: Room[]
  page: number
  pageSize: number
  total: number
}

interface RawRoomsResponse {
  items: Room[]
  page: number
  page_size?: number
  pageSize?: number
  total: number
}

export function normalizeRoomsResponse(raw: RawRoomsResponse): RoomsResponse {
  return {
    items: raw.items,
    page: raw.page,
    pageSize: raw.pageSize ?? raw.page_size ?? 10,
    total: raw.total,
  }
}

function buildParams(query: RoomsQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: query.page ?? 1,
    page_size: query.pageSize ?? 10,
  }
  if (query.q?.trim()) params.q = query.q.trim()
  if (query.status) params.status = query.status
  if (typeof query.capacityMin === 'number' && query.capacityMin > 0) {
    params.capacity_min = query.capacityMin
  }
  if (query.equipment?.length) params.equipment = query.equipment.join(',')
  return params
}

export async function fetchRooms(query: RoomsQuery = {}): Promise<RoomsResponse> {
  const { data } = await http.get<RawRoomsResponse>('/rooms', { params: buildParams(query) })
  return normalizeRoomsResponse(data)
}

export async function fetchRoom(id: string): Promise<Room> {
  const { data } = await http.get<Room>(`/rooms/${id}`)
  return data
}

export async function createRoom(input: RoomInput): Promise<Room> {
  const { data } = await http.post<Room>('/rooms', input)
  return data
}

export async function updateRoom(id: string, input: RoomUpdateInput): Promise<Room> {
  const { data } = await http.patch<Room>(`/rooms/${id}`, input)
  return data
}

export async function deleteRoom(id: string): Promise<void> {
  await http.delete(`/rooms/${id}`)
}

export async function fetchEquipment(): Promise<EquipmentOption[]> {
  const { data } = await http.get<EquipmentOption[]>('/equipment')
  return data
}
