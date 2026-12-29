import type { BookingStatus, EquipmentOption, RoomStatus } from '@/types/domain'

export const EQUIPMENT_OPTIONS: EquipmentOption[] = [
  { key: 'projector', label: 'Проектор' },
  { key: 'microphone', label: 'Микрофон' },
  { key: 'wifi', label: 'Wi-Fi' },
  { key: 'computers', label: 'Компьютеры' },
  { key: 'board', label: 'Доска' },
  { key: 'screen', label: 'Экран' },
  { key: 'video', label: 'Видеоконференция' },
]

export const EQUIPMENT_LABEL: Record<string, string> = Object.fromEntries(
  EQUIPMENT_OPTIONS.map((item) => [item.key, item.label]),
)

export const ROOM_STATUS_LABEL: Record<RoomStatus, string> = {
  available: 'Доступна',
  booked: 'Забронирована',
  maintenance: 'На обслуживании',
}

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  active: 'Активно',
  cancelled: 'Отменено',
}

export const PAGE_SIZE_OPTIONS = [5, 10, 25, 50]
