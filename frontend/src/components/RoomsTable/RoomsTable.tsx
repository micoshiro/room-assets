import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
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
  Groups2Outlined,
  MeetingRoomOutlined,
  VisibilityOutlined,
} from '@mui/icons-material'
import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { RoomStatusChip } from '@/components/StatusChip'
import { EQUIPMENT_LABEL } from '@/config/constants'
import type { Room } from '@/types/domain'

export interface RoomsTableProps {
  rooms: Room[]
  loading: boolean
  error?: string | null
  onRetry?: () => void
  onView?: (room: Room) => void
  onEdit?: (room: Room) => void
  onDelete?: (room: Room) => void
}

const SKELETON_ROWS = 5

export function RoomsTable({
  rooms,
  loading,
  error,
  onRetry,
  onView,
  onEdit,
  onDelete,
}: RoomsTableProps) {
  if (error && rooms.length === 0) {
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

  if (!loading && rooms.length === 0) {
    return (
      <Paper elevation={0} sx={{ border: '1px solid #e4e9f2', borderRadius: 4, p: 2 }}>
        <EmptyState
          icon={<MeetingRoomOutlined />}
          title="Аудитории не найдены"
          description="Попробуйте изменить поисковый запрос или сбросить фильтры. Если каталог пуст, добавьте первую аудиторию."
        />
      </Paper>
    )
  }

  return (
    <Paper elevation={0} sx={{ border: '1px solid #e4e9f2', borderRadius: 4, overflow: 'hidden' }}>
      <TableContainer>
        <Table size="small" sx={{ minWidth: 820 }}>
          <TableHead>
            <TableRow>
              <TableCell>Аудитория</TableCell>
              <TableCell align="right">Вместимость</TableCell>
              <TableCell>Оборудование</TableCell>
              <TableCell>Статус</TableCell>
              <TableCell align="center">Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading
              ? Array.from({ length: SKELETON_ROWS }).map((_, index) => (
                  <TableRow key={`skeleton-${index}`}>
                    <TableCell>
                      <Skeleton width={150} />
                      <Skeleton width={210} />
                    </TableCell>
                    <TableCell align="right">
                      <Skeleton width={36} sx={{ ml: 'auto' }} />
                    </TableCell>
                    <TableCell>
                      <Skeleton width={190} />
                    </TableCell>
                    <TableCell>
                      <Skeleton width={92} />
                    </TableCell>
                    <TableCell align="center">
                      <Skeleton width={100} sx={{ mx: 'auto' }} />
                    </TableCell>
                  </TableRow>
                ))
              : rooms.map((room) => (
                  <TableRow key={room.id} hover>
                    <TableCell>
                      <Stack spacing={0.6}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Box
                            sx={{
                              px: 1,
                              py: 0.25,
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
                        {room.note && (
                          <Tooltip title={room.note}>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{
                                maxWidth: 360,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {room.note}
                            </Typography>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell align="right">
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: 'center', justifyContent: 'flex-end' }}
                      >
                        <Groups2Outlined fontSize="small" color="action" />
                        <span>{room.capacity}</span>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      {room.equipment.length ? (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {room.equipment.map((key) => (
                            <Tooltip key={key} title={EQUIPMENT_LABEL[key] ?? key}>
                              <Box
                                component="span"
                                sx={{
                                  px: 1,
                                  py: 0.35,
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  color: '#475569',
                                  background: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: 1.5,
                                }}
                              >
                                {EQUIPMENT_LABEL[key] ?? key}
                              </Box>
                            </Tooltip>
                          ))}
                        </Box>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          —
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <RoomStatusChip status={room.status} />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.25} sx={{ justifyContent: 'center' }}>
                        <Tooltip title="Подробнее">
                          <IconButton
                            size="small"
                            aria-label={`Подробнее об аудитории ${room.code}`}
                            onClick={() => onView?.(room)}
                          >
                            <VisibilityOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Редактировать">
                          <IconButton
                            size="small"
                            aria-label={`Редактировать аудиторию ${room.code}`}
                            onClick={() => onEdit?.(room)}
                          >
                            <EditOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Удалить">
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Удалить аудиторию ${room.code}`}
                            onClick={() => onDelete?.(room)}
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
