import Chip from '@mui/material/Chip'
import { BOOKING_STATUS_LABEL, ROOM_STATUS_LABEL } from '@/config/constants'
import type { BookingStatus, RoomStatus } from '@/types/domain'

const roomColors: Record<RoomStatus, 'success' | 'warning' | 'default'> = {
  available: 'success',
  booked: 'warning',
  maintenance: 'default',
}

export function RoomStatusChip({ status }: { status: RoomStatus }) {
  return (
    <Chip
      label={ROOM_STATUS_LABEL[status]}
      size="small"
      color={roomColors[status]}
      variant={status === 'maintenance' ? 'outlined' : 'filled'}
    />
  )
}

export function BookingStatusChip({ status }: { status: BookingStatus }) {
  return (
    <Chip
      label={BOOKING_STATUS_LABEL[status]}
      size="small"
      color={status === 'active' ? 'success' : 'default'}
      variant={status === 'active' ? 'filled' : 'outlined'}
    />
  )
}
