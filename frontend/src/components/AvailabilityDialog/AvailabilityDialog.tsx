import { useEffect, useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { EventAvailableRounded } from '@mui/icons-material'
import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { getApiErrorMessage } from '@/api/http'
import { checkAvailability } from '@/api/bookingsApi'
import { EQUIPMENT_LABEL, EQUIPMENT_OPTIONS } from '@/config/constants'
import {
  defaultLocalDateTime,
  formatDateTime,
  fromLocalInputValue,
  getLocalTimeZone,
} from '@/utils/date'
import type { Room } from '@/types/domain'

export interface AvailabilityDialogProps {
  open: boolean
  onClose: () => void
  onPick: (room: Room, startsAt: string, endsAt: string) => void
}

export function AvailabilityDialog({ open, onClose, onPick }: AvailabilityDialogProps) {
  const [startsAt, setStartsAt] = useState(() => defaultLocalDateTime(10))
  const [endsAt, setEndsAt] = useState(() => defaultLocalDateTime(70))
  const [capacityMin, setCapacityMin] = useState('')
  const [equipment, setEquipment] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<Room[] | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setResults(null)
  }, [open])

  const toggleEquipment = (key: string) => {
    setEquipment((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const start = new Date(startsAt).getTime()
    const end = new Date(endsAt).getTime()
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
      setError('Окончание должно быть позже начала')
      return
    }

    setLoading(true)
    try {
      const items = await checkAvailability({
        startsAt: fromLocalInputValue(startsAt),
        endsAt: fromLocalInputValue(endsAt),
        capacityMin: Number(capacityMin) > 0 ? Number(capacityMin) : undefined,
        equipment,
      })
      setResults(items)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось проверить доступность аудиторий'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        Подбор свободной аудитории
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Укажите интервал и требования — сервер вернёт аудитории без пересечений с активными
          бронями. Время в локальной таймзоне ({getLocalTimeZone()}).
        </Typography>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}

            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 0.6fr' },
              }}
            >
              <TextField
                label="Начало"
                type="datetime-local"
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                required
              />
              <TextField
                label="Окончание"
                type="datetime-local"
                value={endsAt}
                onChange={(event) => setEndsAt(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                required
              />
              <TextField
                label="Вместимость от"
                type="number"
                value={capacityMin}
                onChange={(event) => setCapacityMin(event.target.value)}
                slotProps={{ htmlInput: { min: 0 } }}
              />
            </Box>

            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 700 }}>
                Необходимое оборудование
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {EQUIPMENT_OPTIONS.map((option) => {
                  const selected = equipment.includes(option.key)
                  return (
                    <Chip
                      key={option.key}
                      label={option.label}
                      size="small"
                      clickable
                      color={selected ? 'primary' : 'default'}
                      variant={selected ? 'filled' : 'outlined'}
                      onClick={() => toggleEquipment(option.key)}
                      aria-pressed={selected}
                    />
                  )
                })}
              </Box>
            </Box>

            {results && (
              <Box>
                <Stack direction="row" spacing={1} sx={{ mb: 1, alignItems: 'center' }}>
                  <EventAvailableRounded color="primary" fontSize="small" />
                  <Typography sx={{ fontWeight: 700 }}>
                    Найдено подходящих аудиторий: {results.length}
                  </Typography>
                </Stack>

                {results.length === 0 ? (
                  <EmptyState
                    icon={<EventAvailableRounded />}
                    title="Свободных аудиторий нет"
                    description="Попробуйте изменить интервал, снизить требования к вместимости или убрать часть оборудования."
                  />
                ) : (
                  <Stack spacing={1}>
                    {results.map((room) => (
                      <Box
                        key={room.id}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 2,
                          flexWrap: 'wrap',
                          p: 1.5,
                          border: '1px solid #e4e9f2',
                          borderRadius: 3,
                          backgroundColor: '#fbfcff',
                        }}
                      >
                        <Box>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <Box
                              sx={{
                                px: 1,
                                py: 0.2,
                                fontSize: 11.5,
                                fontWeight: 800,
                                color: 'primary.main',
                                background: '#eff6ff',
                                borderRadius: 1.5,
                              }}
                            >
                              {room.code}
                            </Box>
                            <Typography sx={{ fontWeight: 700 }}>{room.name}</Typography>
                          </Stack>
                          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                            До {room.capacity} человек
                            {room.equipment.length > 0 &&
                              ` · ${room.equipment
                                .map((key) => EQUIPMENT_LABEL[key] ?? key)
                                .join(', ')}`}
                          </Typography>
                        </Box>
                        <Button
                          size="sm"
                          onClick={() => {
                            onPick(room, fromLocalInputValue(startsAt), fromLocalInputValue(endsAt))
                            onClose()
                          }}
                        >
                          Забронировать
                        </Button>
                      </Box>
                    ))}
                  </Stack>
                )}
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Интервал: {formatDateTime(fromLocalInputValue(startsAt))} —{' '}
                  {formatDateTime(fromLocalInputValue(endsAt))}
                </Typography>
              </Box>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2.5 }}>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Закрыть
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Подбор…' : 'Подобрать аудитории'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
