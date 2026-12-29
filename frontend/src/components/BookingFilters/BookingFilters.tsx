import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import InputAdornment from '@mui/material/InputAdornment'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import TextField from '@mui/material/TextField'
import { RestartAltRounded, SearchRounded } from '@mui/icons-material'
import { Button } from '@/components/Button'
import { BOOKING_STATUS_LABEL } from '@/config/constants'
import type { BookingStatus, Room } from '@/types/domain'

export interface BookingFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  roomId: string
  onRoomChange: (value: string) => void
  status: BookingStatus | 'all'
  onStatusChange: (value: BookingStatus | 'all') => void
  dateFrom: string
  onDateFromChange: (value: string) => void
  dateTo: string
  onDateToChange: (value: string) => void
  rooms: Room[]
  onReset: () => void
}

export function BookingFilters({
  search,
  onSearchChange,
  roomId,
  onRoomChange,
  status,
  onStatusChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  rooms,
  onReset,
}: BookingFiltersProps) {
  const hasFilters = Boolean(search.trim() || roomId || status !== 'all' || dateFrom || dateTo)

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, md: 2.5 },
        mb: 3,
        border: '1px solid #e4e9f2',
        borderRadius: 4,
        backgroundColor: 'rgba(255,255,255,0.82)',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          alignItems: 'center',
          gridTemplateColumns: {
            xs: '1fr',
            sm: '1fr 1fr',
            lg: 'minmax(210px, 1.4fr) minmax(160px, 0.9fr) minmax(150px, 0.8fr) minmax(140px, 0.7fr) minmax(140px, 0.7fr) auto',
          },
        }}
      >
        <TextField
          label="Поиск по названию или организатору"
          placeholder="Например, лекция или Петрова"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />

        <FormControl>
          <InputLabel id="booking-room-filter-label">Аудитория</InputLabel>
          <Select
            labelId="booking-room-filter-label"
            label="Аудитория"
            value={roomId}
            onChange={(event) => onRoomChange(event.target.value)}
          >
            <MenuItem value="">Все аудитории</MenuItem>
            {rooms.map((room) => (
              <MenuItem key={room.id} value={room.id}>
                {room.code} — {room.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl>
          <InputLabel id="booking-status-filter-label">Статус</InputLabel>
          <Select
            labelId="booking-status-filter-label"
            label="Статус"
            value={status}
            onChange={(event) => onStatusChange(event.target.value as BookingStatus | 'all')}
          >
            <MenuItem value="all">Все статусы</MenuItem>
            {(Object.keys(BOOKING_STATUS_LABEL) as BookingStatus[]).map((key) => (
              <MenuItem key={key} value={key}>
                {BOOKING_STATUS_LABEL[key]}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          label="С даты"
          type="date"
          value={dateFrom}
          onChange={(event) => onDateFromChange(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />

        <TextField
          label="По дату"
          type="date"
          value={dateTo}
          onChange={(event) => onDateToChange(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />

        <Button variant="secondary" onClick={onReset} disabled={!hasFilters}>
          <RestartAltRounded fontSize="small" />
          Сбросить
        </Button>
      </Box>
    </Paper>
  )
}
