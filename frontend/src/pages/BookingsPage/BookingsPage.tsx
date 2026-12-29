import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import { AccessTimeOutlined, AddRounded, AutoAwesomeOutlined, RefreshRounded } from '@mui/icons-material'
import type { BookingsResponse } from '@/api/bookingsApi'
import {
  deleteBooking,
  fetchBookings,
  updateBooking,
} from '@/api/bookingsApi'
import { fetchRooms } from '@/api/roomsApi'
import { getApiErrorMessage } from '@/api/http'
import { AvailabilityDialog } from '@/components/AvailabilityDialog'
import {
  BookingFormDialog,
  type BookingInitialValues,
} from '@/components/BookingFormDialog'
import { BookingFilters } from '@/components/BookingFilters'
import { BookingsTable } from '@/components/BookingsTable'
import { Button } from '@/components/Button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader } from '@/components/PageHeader'
import { PAGE_SIZE_OPTIONS } from '@/config/constants'
import { useNotifications } from '@/context/notifications'
import { useDebounce } from '@/hooks'
import {
  fromLocalDateEnd,
  fromLocalDateStart,
  getLocalTimeZone,
} from '@/utils/date'
import type { Booking, BookingStatus, Room } from '@/types/domain'

const EMPTY_RESPONSE: BookingsResponse = { items: [], page: 1, pageSize: 10, total: 0 }

interface BookingDialogState {
  open: boolean
  mode: 'create' | 'edit'
  booking: Booking | null
  initial?: BookingInitialValues
}

export function BookingsPage() {
  const { notify } = useNotifications()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 350)
  const [roomId, setRoomId] = useState('')
  const [status, setStatus] = useState<BookingStatus | 'all'>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [reloadToken, setReloadToken] = useState(0)

  const [data, setData] = useState<BookingsResponse>(EMPTY_RESPONSE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [rooms, setRooms] = useState<Room[]>([])
  const [roomsError, setRoomsError] = useState<string | null>(null)

  const [dialog, setDialog] = useState<BookingDialogState>({
    open: false,
    mode: 'create',
    booking: null,
  })
  const [availabilityOpen, setAvailabilityOpen] = useState(false)
  const [deleting, setDeleting] = useState<Booking | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setRoomsError(null)
    fetchRooms({ page: 1, pageSize: 100 })
      .then((response) => {
        if (!cancelled) setRooms(response.items)
      })
      .catch((err: unknown) => {
        if (!cancelled) setRoomsError(getApiErrorMessage(err, 'Не удалось загрузить аудитории'))
      })
    return () => {
      cancelled = true
    }
  }, [reloadToken])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    fetchBookings({
      page: page + 1,
      pageSize,
      q: debouncedSearch,
      roomId: roomId || undefined,
      status: status === 'all' ? undefined : status,
      dateFrom: dateFrom ? fromLocalDateStart(dateFrom) : undefined,
      dateTo: dateTo ? fromLocalDateEnd(dateTo) : undefined,
    })
      .then((response) => {
        if (cancelled) return
        setData(response)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(getApiErrorMessage(err, 'Не удалось загрузить бронирования'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedSearch, roomId, status, dateFrom, dateTo, page, pageSize, reloadToken])

  const refresh = () => setReloadToken((token) => token + 1)

  const resetFilters = () => {
    setSearch('')
    setRoomId('')
    setStatus('all')
    setDateFrom('')
    setDateTo('')
    setPage(0)
  }

  const handleSaved = (booking: Booking) => {
    setDialog({ open: false, mode: 'create', booking: null })
    notify(`Бронирование «${booking.title}» сохранено`)
    refresh()
  }

  const handleStatusChange = async (booking: Booking, nextStatus: BookingStatus) => {
    try {
      await updateBooking(booking.id, { status: nextStatus })
      notify(
        nextStatus === 'cancelled'
          ? `Бронирование «${booking.title}» отменено`
          : `Бронирование «${booking.title}» восстановлено`,
        'info',
      )
      refresh()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Не удалось изменить статус бронирования'), 'error')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      await deleteBooking(deleting.id)
      notify(`Бронирование «${deleting.title}» удалено`)
      setDeleting(null)
      refresh()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Не удалось удалить бронирование'), 'error')
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Бронирования"
        title="Расписание аудиторий"
        subtitle="Создавайте, переносите и отменяйте брони. Пересечение интервалов для одной аудитории блокируется на сервере."
        actions={
          <>
            <Button variant="secondary" onClick={refresh} disabled={loading}>
              <RefreshRounded fontSize="small" />
              Обновить
            </Button>
            <Button variant="secondary" onClick={() => setAvailabilityOpen(true)}>
              <AutoAwesomeOutlined fontSize="small" />
              Подобрать аудиторию
            </Button>
            <Button
              onClick={() => setDialog({ open: true, mode: 'create', booking: null })}
            >
              <AddRounded fontSize="small" />
              Новое бронирование
            </Button>
          </>
        }
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <Chip
          size="small"
          icon={<AccessTimeOutlined />}
          label={`Время отображается в ${getLocalTimeZone()}`}
          variant="outlined"
          sx={{ backgroundColor: '#fff' }}
        />
        <Typography variant="caption" color="text.secondary">
          На сервере все моменты времени хранятся в UTC.
        </Typography>
      </Box>

      {roomsError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {roomsError}. Фильтр по аудиториям и выбор аудитории при создании брони могут быть
          недоступны.
        </Alert>
      )}

      <BookingFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(0)
        }}
        roomId={roomId}
        onRoomChange={(value) => {
          setRoomId(value)
          setPage(0)
        }}
        status={status}
        onStatusChange={(value) => {
          setStatus(value)
          setPage(0)
        }}
        dateFrom={dateFrom}
        onDateFromChange={(value) => {
          setDateFrom(value)
          setPage(0)
        }}
        dateTo={dateTo}
        onDateToChange={(value) => {
          setDateTo(value)
          setPage(0)
        }}
        rooms={rooms}
        onReset={resetFilters}
      />

      {error && data.items.length > 0 && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <BookingsTable
        bookings={data.items}
        loading={loading}
        error={error}
        onRetry={refresh}
        onEdit={(booking) => setDialog({ open: true, mode: 'edit', booking })}
        onDelete={setDeleting}
        onStatusChange={handleStatusChange}
      />

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          mt: 1.5,
        }}
      >
        <Box sx={{ pl: 1 }}>
          <Box component="span" sx={{ fontSize: 13, color: 'text.secondary' }}>
            Найдено бронирований: <strong>{data.total}</strong>
          </Box>
        </Box>
        <TablePagination
          component="div"
          count={data.total}
          page={page}
          rowsPerPage={pageSize}
          rowsPerPageOptions={PAGE_SIZE_OPTIONS}
          labelRowsPerPage="На странице"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count}`}
          onPageChange={(_, nextPage) => setPage(nextPage)}
          onRowsPerPageChange={(event) => {
            setPageSize(Number(event.target.value))
            setPage(0)
          }}
        />
      </Box>

      <BookingFormDialog
        open={dialog.open}
        mode={dialog.mode}
        booking={dialog.booking}
        rooms={rooms}
        initial={dialog.initial}
        onClose={() => setDialog({ open: false, mode: 'create', booking: null })}
        onSaved={handleSaved}
      />

      <AvailabilityDialog
        open={availabilityOpen}
        onClose={() => setAvailabilityOpen(false)}
        onPick={(room, startsAt, endsAt) => {
          setAvailabilityOpen(false)
          setDialog({
            open: true,
            mode: 'create',
            booking: null,
            initial: { roomId: room.id, startsAt, endsAt },
          })
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить бронирование?"
        description={
          deleting
            ? `Бронирование «${deleting.title}» будет удалено без возможности восстановления.`
            : ''
        }
        confirmLabel="Удалить"
        danger
        loading={deleteLoading}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deleteLoading) setDeleting(null)
        }}
      />
    </>
  )
}
