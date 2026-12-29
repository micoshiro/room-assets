import { useEffect, useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { Button } from '@/components/Button'
import { getApiErrorMessage, getApiProblem } from '@/api/http'
import { createBooking, updateBooking } from '@/api/bookingsApi'
import { useAuth } from '@/context/auth'
import {
  defaultLocalDateTime,
  formatDateTime,
  formatTime,
  fromLocalInputValue,
  getLocalTimeZone,
  toLocalInputValue,
} from '@/utils/date'
import type { Booking, Room } from '@/types/domain'

export interface BookingInitialValues {
  roomId?: string
  startsAt?: string
  endsAt?: string
}

export interface BookingFormDialogProps {
  open: boolean
  mode: 'create' | 'edit'
  booking?: Booking | null
  rooms: Room[]
  initial?: BookingInitialValues
  onClose: () => void
  onSaved: (booking: Booking) => void
}

interface FormState {
  title: string
  roomId: string
  startsAt: string
  endsAt: string
  organizerName: string
  participantsCount: string
  notes: string
}

function emptyForm(rooms: Room[], organizerName: string, initial?: BookingInitialValues): FormState {
  const defaultRoom =
    initial?.roomId ??
    rooms.find((room) => room.status === 'available')?.id ??
    rooms[0]?.id ??
    ''

  const start = initial?.startsAt ? toLocalInputValue(initial.startsAt) : defaultLocalDateTime(10)
  const end = initial?.endsAt ? toLocalInputValue(initial.endsAt) : defaultLocalDateTime(70)

  return {
    title: '',
    roomId: defaultRoom,
    startsAt: start,
    endsAt: end,
    organizerName,
    participantsCount: '1',
    notes: '',
  }
}

export function BookingFormDialog({
  open,
  mode,
  booking,
  rooms,
  initial,
  onClose,
  onSaved,
}: BookingFormDialogProps) {
  const { user } = useAuth()
  const [form, setForm] = useState<FormState>(() => emptyForm(rooms, user?.name ?? '', initial))
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const initialRoomId = initial?.roomId
  const initialStartsAt = initial?.startsAt
  const initialEndsAt = initial?.endsAt

  useEffect(() => {
    if (!open) return
    setError(null)
    setFieldErrors({})
    if (mode === 'edit' && booking) {
      setForm({
        title: booking.title,
        roomId: booking.roomId,
        startsAt: toLocalInputValue(booking.startsAt),
        endsAt: toLocalInputValue(booking.endsAt),
        organizerName: booking.organizerName ?? '',
        participantsCount: String(booking.participantsCount),
        notes: booking.notes ?? '',
      })
    } else {
      setForm(
        emptyForm(rooms, user?.name ?? '', {
          roomId: initialRoomId,
          startsAt: initialStartsAt,
          endsAt: initialEndsAt,
        }),
      )
    }
  }, [open, mode, booking, rooms, user?.name, initialRoomId, initialStartsAt, initialEndsAt])

  const selectedRoom = rooms.find((room) => room.id === form.roomId)
  const missingSelectedRoom =
    form.roomId && !selectedRoom && booking?.roomId === form.roomId ? booking.room : null

  const validate = () => {
    const errors: Record<string, string> = {}
    if (!form.title.trim()) errors.title = 'Укажите название бронирования'
    if (!form.roomId) errors.roomId = 'Выберите аудиторию'
    if (!form.startsAt) errors.startsAt = 'Укажите начало'
    if (!form.endsAt) errors.endsAt = 'Укажите окончание'

    if (form.startsAt && form.endsAt) {
      const start = new Date(form.startsAt).getTime()
      const end = new Date(form.endsAt).getTime()
      if (Number.isFinite(start) && Number.isFinite(end) && start >= end) {
        errors.endsAt = 'Окончание должно быть позже начала'
      }
    }

    const participants = Number(form.participantsCount)
    if (
      form.participantsCount.trim() === '' ||
      !Number.isFinite(participants) ||
      !Number.isInteger(participants) ||
      participants < 0
    ) {
      errors.participantsCount = 'Введите целое число не меньше 0'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    if (!validate()) return

    setSaving(true)
    setError(null)
    try {
      const common = {
        title: form.title.trim(),
        roomId: form.roomId,
        startsAt: fromLocalInputValue(form.startsAt),
        endsAt: fromLocalInputValue(form.endsAt),
        organizerName: form.organizerName.trim(),
        participantsCount: Number(form.participantsCount),
        notes: form.notes.trim(),
      }

      const saved =
        mode === 'edit' && booking
          ? await updateBooking(booking.id, common)
          : await createBooking(common)
      onSaved(saved)
    } catch (err) {
      const problem = getApiProblem(err)
      if (problem?.conflicts?.length) {
        const conflictText = problem.conflicts
          .map(
            (conflict) =>
              `«${conflict.title}» (${formatDateTime(conflict.startsAt)}–${formatTime(conflict.endsAt)})`,
          )
          .join(', ')
        setError(
          `${problem.detail ?? 'Интервал пересекается с существующей бронью'}: ${conflictText}`,
        )
      } else {
        setError(getApiErrorMessage(err, 'Не удалось сохранить бронирование'))
      }
    } finally {
      setSaving(false)
    }
  }

  const close = () => {
    if (saving) return
    onClose()
  }

  return (
    <Dialog open={open} onClose={close} maxWidth="md" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        {mode === 'edit' ? 'Редактирование бронирования' : 'Новое бронирование'}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Время вводится в локальной таймзоне ({getLocalTimeZone()}), а на сервер сохраняется в UTC.
        </Typography>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            {rooms.length === 0 && (
              <Alert severity="warning">
                В каталоге нет аудиторий. Сначала добавьте аудиторию, затем создайте бронирование.
              </Alert>
            )}
            {selectedRoom?.status === 'maintenance' && (
              <Alert severity="warning">
                Аудитория {selectedRoom.code} находится на обслуживании. Сервер может отклонить
                бронирование.
              </Alert>
            )}

            <TextField
              label="Название"
              placeholder="Например, Лекция по базам данных"
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              error={Boolean(fieldErrors.title)}
              helperText={fieldErrors.title}
              disabled={saving}
              required
              autoFocus
            />

            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              }}
            >
              <FormControl fullWidth error={Boolean(fieldErrors.roomId)} disabled={saving}>
                <InputLabel id="booking-room-label">Аудитория</InputLabel>
                <Select
                  labelId="booking-room-label"
                  label="Аудитория"
                  value={form.roomId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, roomId: event.target.value }))
                  }
                >
                  {missingSelectedRoom && (
                    <MenuItem value={missingSelectedRoom.id}>
                      {missingSelectedRoom.code} — {missingSelectedRoom.name}
                    </MenuItem>
                  )}
                  {rooms.map((room) => (
                    <MenuItem
                      key={room.id}
                      value={room.id}
                      disabled={room.status === 'maintenance' && room.id !== booking?.roomId}
                    >
                      {room.code} — {room.name} · до {room.capacity} чел.
                    </MenuItem>
                  ))}
                </Select>
                {fieldErrors.roomId && (
                  <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                    {fieldErrors.roomId}
                  </Typography>
                )}
              </FormControl>

              <TextField
                label="Количество участников"
                type="number"
                value={form.participantsCount}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    participantsCount: event.target.value,
                  }))
                }
                error={Boolean(fieldErrors.participantsCount)}
                helperText={fieldErrors.participantsCount}
                disabled={saving}
                slotProps={{ htmlInput: { min: 0, step: 1 } }}
              />

              <TextField
                label="Начало"
                type="datetime-local"
                value={form.startsAt}
                onChange={(event) =>
                  setForm((current) => ({ ...current, startsAt: event.target.value }))
                }
                error={Boolean(fieldErrors.startsAt)}
                helperText={fieldErrors.startsAt}
                disabled={saving}
                slotProps={{ inputLabel: { shrink: true } }}
                required
              />

              <TextField
                label="Окончание"
                type="datetime-local"
                value={form.endsAt}
                onChange={(event) =>
                  setForm((current) => ({ ...current, endsAt: event.target.value }))
                }
                error={Boolean(fieldErrors.endsAt)}
                helperText={fieldErrors.endsAt}
                disabled={saving}
                slotProps={{ inputLabel: { shrink: true } }}
                required
              />

              <TextField
                label="Организатор"
                value={form.organizerName}
                onChange={(event) =>
                  setForm((current) => ({ ...current, organizerName: event.target.value }))
                }
                disabled={saving}
                placeholder="ФИО или подразделение"
                sx={{ gridColumn: { sm: 'span 2' } }}
              />
            </Box>

            <TextField
              label="Комментарий"
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              multiline
              minRows={2}
              disabled={saving}
              placeholder="Что нужно подготовить к мероприятию"
            />

            <Typography variant="caption" color="text.secondary">
              Сервер проверит пересечение интервалов для выбранной аудитории. Соседние брони
              (например, 10:00–11:00 и 11:00–12:00) конфликтом не считаются.
            </Typography>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2.5 }}>
          <Button variant="secondary" onClick={close} disabled={saving}>
            Отмена
          </Button>
          <Button type="submit" disabled={saving || rooms.length === 0}>
            {saving
              ? 'Сохранение…'
              : mode === 'edit'
                ? 'Сохранить изменения'
                : 'Создать бронирование'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
