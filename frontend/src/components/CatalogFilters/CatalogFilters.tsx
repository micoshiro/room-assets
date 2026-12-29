import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import FormControl from '@mui/material/FormControl'
import InputAdornment from '@mui/material/InputAdornment'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { SearchRounded, RestartAltRounded } from '@mui/icons-material'
import { EQUIPMENT_OPTIONS, ROOM_STATUS_LABEL } from '@/config/constants'
import type { RoomStatus } from '@/types/domain'
import { Button } from '@/components/Button'

export interface CatalogFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  status: RoomStatus | 'all'
  onStatusChange: (value: RoomStatus | 'all') => void
  capacityMin: string
  onCapacityMinChange: (value: string) => void
  equipment: string[]
  onToggleEquipment: (key: string) => void
  onReset: () => void
}

export function CatalogFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  capacityMin,
  onCapacityMinChange,
  equipment,
  onToggleEquipment,
  onReset,
}: CatalogFiltersProps) {
  const hasFilters = Boolean(
    search.trim() || status !== 'all' || capacityMin.trim() || equipment.length,
  )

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
      <Stack spacing={2}>
        <Box
          sx={{
            display: 'grid',
            gap: 1.5,
            alignItems: 'center',
            gridTemplateColumns: {
              xs: '1fr',
              sm: '1fr 1fr',
              md: 'minmax(240px, 1.5fr) minmax(170px, 0.8fr) minmax(160px, 0.7fr) auto',
            },
          }}
        >
          <TextField
            label="Поиск по номеру или названию"
            placeholder="Например, 201 или конференц-зал"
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
            <InputLabel id="room-status-filter-label">Статус</InputLabel>
            <Select
              labelId="room-status-filter-label"
              label="Статус"
              value={status}
              onChange={(event) => onStatusChange(event.target.value as RoomStatus | 'all')}
            >
              <MenuItem value="all">Все статусы</MenuItem>
              {(Object.keys(ROOM_STATUS_LABEL) as RoomStatus[]).map((key) => (
                <MenuItem key={key} value={key}>
                  {ROOM_STATUS_LABEL[key]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Вместимость от"
            type="number"
            value={capacityMin}
            onChange={(event) => onCapacityMinChange(event.target.value)}
            slotProps={{ htmlInput: { min: 0 } }}
          />

          <Button variant="secondary" onClick={onReset} disabled={!hasFilters}>
            <RestartAltRounded fontSize="small" />
            Сбросить
          </Button>
        </Box>

        <Box>
          <Typography
            variant="caption"
            sx={{ display: 'block', mb: 1, color: 'text.secondary', fontWeight: 700 }}
          >
            Оборудование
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
                  onClick={() => onToggleEquipment(option.key)}
                  aria-pressed={selected}
                />
              )
            })}
          </Box>
        </Box>
      </Stack>
    </Paper>
  )
}
