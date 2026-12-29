import { useEffect, useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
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
import { EQUIPMENT_OPTIONS, ROOM_STATUS_LABEL } from '@/config/constants'
import { getApiErrorMessage } from '@/api/http'
import { createRoom, updateRoom } from '@/api/roomsApi'
import type { Room, RoomStatus } from '@/types/domain'

export type RoomDialogMode = 'create' | 'edit' | 'view'

export interface RoomFormDialogProps {
  open: boolean
  mode: RoomDialogMode
  room?: Room | null
  onClose: () => void
  onSaved: (room: Room) => void
  onEdit?: (room: Room) => void
}

interface FormState {
  code: string
  name: string
  capacity: string
  status: RoomStatus
  equipment: string[]
  note: string
}

const EMPTY_FORM: FormState = {
  code: '',
  name: '',
  capacity: '',
  status: 'available',
  equipment: [],
  note: '',
}

export function RoomFormDialog({
  open,
  mode,
  room,
  onClose,
  onSaved,
  onEdit,
}: RoomFormDialogProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    setFieldErrors({})
    if (room) {
      setForm({
        code: room.code,
        name: room.name,
        capacity: String(room.capacity),
        status: room.status,
        equipment: [...room.equipment],
        note: room.note ?? '',
      })
    } else {
      setForm(EMPTY_FORM)
    }
  }, [open, room, mode])

  const isView = mode === 'view'
  const isCreate = mode === 'create'

  const toggleEquipment = (key: string) => {
    setForm((current) => ({
      ...current,
      equipment: current.equipment.includes(key)
        ? current.equipment.filter((item) => item !== key)
        : [...current.equipment, key],
    }))
  }

  const validate = () => {
    const errors: Record<string, string> = {}
    if (isCreate && !form.code.trim()) errors.code = 'Укажите номер аудитории'
    if (!form.name.trim()) errors.name = 'Укажите название'
    const capacity = Number(form.capacity)
    if (
      form.capacity.trim() === '' ||
      !Number.isFinite(capacity) ||
      !Number.isInteger(capacity) ||
      capacity < 0
    ) {
      errors.capacity = 'Введите целое число не меньше 0'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isView || saving) return
    if (!validate()) return

    setSaving(true)
    setError(null)
    try {
      const base = {
        name: form.name.trim(),
        capacity: Number(form.capacity),
        equipment: form.equipment,
        status: form.status,
      }
      const saved = isCreate
        ? await createRoom({
            ...base,
            code: form.code.trim(),
            note: form.note.trim() || undefined,
          })
        : await updateRoom(room!.id, {
            ...base,
            note: form.note.trim(),
          })
      onSaved(saved)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось сохранить аудиторию'))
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
        {isView
          ? `Аудитория ${room?.code ?? ''}`
          : isCreate
            ? 'Новая аудитория'
            : 'Редактирование аудитории'}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {isView
            ? 'Карточка аудитории из каталога'
            : 'Заполните основные параметры. Номер аудитории должен быть уникальным.'}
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
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              }}
            >
              <TextField
                label="Номер аудитории"
                value={form.code}
                onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))}
                error={Boolean(fieldErrors.code)}
                helperText={fieldErrors.code || (isCreate ? 'Например, 201' : 'Номер нельзя изменить')}
                disabled={!isCreate || saving}
                required
              />
              <TextField
                label="Название"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                error={Boolean(fieldErrors.name)}
                helperText={fieldErrors.name}
                disabled={isView || saving}
                required
              />
              <TextField
                label="Вместимость, человек"
                type="number"
                value={form.capacity}
                onChange={(event) =>
                  setForm((current) => ({ ...current, capacity: event.target.value }))
                }
                error={Boolean(fieldErrors.capacity)}
                helperText={fieldErrors.capacity}
                disabled={isView || saving}
                slotProps={{ htmlInput: { min: 0, step: 1 } }}
                required
              />
              <FormControl fullWidth disabled={isView || saving}>
                <InputLabel id="room-form-status-label">Статус</InputLabel>
                <Select
                  labelId="room-form-status-label"
                  label="Статус"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value as RoomStatus,
                    }))
                  }
                >
                  {(Object.keys(ROOM_STATUS_LABEL) as RoomStatus[]).map((key) => (
                    <MenuItem key={key} value={key}>
                      {ROOM_STATUS_LABEL[key]}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Box>
              <Typography
                variant="body2"
                sx={{ mb: 1, fontWeight: 700, color: 'text.primary' }}
              >
                Оборудование
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {EQUIPMENT_OPTIONS.map((option) => {
                  const selected = form.equipment.includes(option.key)
                  return (
                    <Chip
                      key={option.key}
                      label={option.label}
                      size="small"
                      clickable={!isView && !saving}
                      color={selected ? 'primary' : 'default'}
                      variant={selected ? 'filled' : 'outlined'}
                      onClick={isView ? undefined : () => toggleEquipment(option.key)}
                      aria-pressed={selected}
                    />
                  )
                })}
              </Box>
            </Box>

            <TextField
              label="Примечание"
              value={form.note}
              onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
              multiline
              minRows={2}
              disabled={isView || saving}
              placeholder="Например, ремонт проектора или особенности входа"
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2.5 }}>
          <Button variant="secondary" onClick={close} disabled={saving}>
            {isView ? 'Закрыть' : 'Отмена'}
          </Button>
          {isView ? (
            <>
              {onEdit && room && (
                <Button onClick={() => onEdit(room)}>Редактировать</Button>
              )}
            </>
          ) : (
            <Button type="submit" disabled={saving}>
              {saving ? 'Сохранение…' : isCreate ? 'Создать аудиторию' : 'Сохранить изменения'}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  )
}
