import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import {
  DeleteOutlined,
  EditOutlined,
  EventAvailableOutlined,
  EventBusyOutlined,
  EventNoteOutlined,
  Groups2Outlined,
} from '@mui/icons-material'
import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { BookingStatusChip } from '@/components/StatusChip'
import { formatDateTime, formatDuration, formatUtc } from '@/utils/date'
import type { Booking, BookingStatus } from '@/types/domain'

export interface BookingsTableProps {
  bookings: Booking[]
  loading: boolean
  error?: string | null
  onRetry?: () => void
  onEdit?: (booking: Booking) => void
  onDelete?: (booking: Booking) => void
  onStatusChange?: (booking: Booking, nextStatus: BookingStatus) => void
}

const SKELETON_ROWS = 5

export function BookingsTable({
  bookings,
  loading,
  error,
  onRetry,
  onEdit,
  onDelete,
  onStatusChange,
}: BookingsTableProps) {
  if (error && bookings.length === 0) {
    return (
      <Alert
        severity="error"
        action={
          onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Повторить
            </Button>
          ) : undefined
        }
      >
        {error}
      </Alert>
    )
  }

  if (!loading && bookings.length === 0) {
    return (
      <Paper elevation={0} sx={{ border: '1px solid #e4e9f2', borderRadius: 4, p: 2 }}>
        <EmptyState
          icon={<EventNoteOutlined />}
          title="Бронирований не найдено"
          description="Измените фильтры или создайте новое бронирование. При пересечении интервалов сервер вернёт конфликт и не сохранит запись."
        />
      </Paper>
    )
  }

  return (
    <Paper elevation={0} sx={{ border: '1px solid #e4e9f2', borderRadius: 4, overflow: 'hidden' }}>
      <TableContainer>
        <Table size="small" sx={{ minWidth: 980 }}>
          <TableHead>
            <TableRow>
              <TableCell>Бронирование</TableCell>
              <TableCell>Аудитория</TableCell>
              <TableCell>Время (локальное)</TableCell>
              <TableCell align="right">Участники</TableCell>
              <TableCell>Статус</TableCell>
              <TableCell align="center">Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading
              ? Array.from({ length: SKELETON_ROWS }).map((_, index) => (
                  <TableRow key={`skeleton-${index}`}>
                    <TableCell>
                      <Skeleton width={170} />
                      <Skeleton width={110} />
                    </TableCell>
                    <TableCell>
                      <Skeleton width={120} />
                    </TableCell>
                    <TableCell>
                      <Skeleton width={170} />
                      <Skeleton width={130} />
                    </TableCell>
                    <TableCell align="right">
                      <Skeleton width={32} sx={{ ml: 'auto' }} />
                    </TableCell>
                    <TableCell>
                      <Skeleton width={70} />
                    </TableCell>
                    <TableCell align="center">
                      <Skeleton width={110} sx={{ mx: 'auto' }} />
                    </TableCell>
                  </TableRow>
                ))
              : bookings.map((booking) => (
                  <TableRow
                    key={booking.id}
                    hover
                    sx={{ opacity: booking.status === 'cancelled' ? 0.68 : 1 }}
                  >
                    <TableCell>
                      <Stack spacing={0.4}>
                        <Typography sx={{ fontWeight: 700 }}>{booking.title}</Typography>
                        {booking.organizerName && (
                          <Typography variant="caption" color="text.secondary">
                            {booking.organizerName}
                          </Typography>
                        )}
                        {booking.notes && (
                          <Tooltip title={booking.notes}>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{
                                maxWidth: 320,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {booking.notes}
                            </Typography>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <Box
                          sx={{
                            px: 0.9,
                            py: 0.2,
                            fontSize: 11,
                            fontWeight: 800,
                            color: 'primary.main',
                            background: '#eff6ff',
                            borderRadius: 1.5,
                          }}
                        >
                          {booking.room.code}
                        </Box>
                        <Typography variant="body2">{booking.room.name}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Tooltip
                        title={`UTC: ${formatUtc(booking.startsAt)} — ${formatUtc(booking.endsAt)}`}
                      >
                        <Stack spacing={0.35}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {formatDateTime(booking.startsAt)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            до {formatDateTime(booking.endsAt)}
                          </Typography>
                          <Chip
                            size="small"
                            label={formatDuration(booking.startsAt, booking.endsAt)}
                            sx={{ alignSelf: 'flex-start', height: 20, fontSize: 11 }}
                          />
                        </Stack>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="right">
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: 'center', justifyContent: 'flex-end' }}
                      >
                        <Groups2Outlined fontSize="small" color="action" />
                        <span>{booking.participantsCount}</span>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <BookingStatusChip status={booking.status} />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.25} sx={{ justifyContent: 'center' }}>
                        <Tooltip title="Редактировать">
                          <IconButton
                            size="small"
                            aria-label={`Редактировать бронирование «${booking.title}»`}
                            onClick={() => onEdit?.(booking)}
                          >
                            <EditOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {booking.status === 'active' ? (
                          <Tooltip title="Отменить бронирование">
                            <IconButton
                              size="small"
                              color="warning"
                              aria-label={`Отменить бронирование «${booking.title}»`}
                              onClick={() => onStatusChange?.(booking, 'cancelled')}
                            >
                              <EventBusyOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Восстановить бронирование">
                            <IconButton
                              size="small"
                              color="success"
                              aria-label={`Восстановить бронирование «${booking.title}»`}
                              onClick={() => onStatusChange?.(booking, 'active')}
                            >
                              <EventAvailableOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Удалить">
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Удалить бронирование «${booking.title}»`}
                            onClick={() => onDelete?.(booking)}
                          >
                            <DeleteOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  )
}
