import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import TablePagination from '@mui/material/TablePagination'
import { AddRounded, RefreshRounded } from '@mui/icons-material'
import type { RoomsResponse } from '@/api/roomsApi'
import { deleteRoom, fetchRooms } from '@/api/roomsApi'
import { getApiErrorMessage } from '@/api/http'
import { Button } from '@/components/Button'
import { CatalogFilters } from '@/components/CatalogFilters'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader } from '@/components/PageHeader'
import { RoomFormDialog, type RoomDialogMode } from '@/components/RoomFormDialog'
import { RoomsTable } from '@/components/RoomsTable'
import { PAGE_SIZE_OPTIONS } from '@/config/constants'
import { useNotifications } from '@/context/notifications'
import { useDebounce } from '@/hooks'
import type { Room, RoomStatus } from '@/types/domain'

const EMPTY_RESPONSE: RoomsResponse = { items: [], page: 1, pageSize: 10, total: 0 }

interface RoomDialogState {
  open: boolean
  mode: RoomDialogMode
  room: Room | null
}

export function CatalogPage() {
  const { notify } = useNotifications()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 350)
  const [status, setStatus] = useState<RoomStatus | 'all'>('all')
  const [capacityMin, setCapacityMin] = useState('')
  const [equipment, setEquipment] = useState<string[]>([])
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [reloadToken, setReloadToken] = useState(0)

  const [data, setData] = useState<RoomsResponse>(EMPTY_RESPONSE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dialog, setDialog] = useState<RoomDialogState>({
    open: false,
    mode: 'create',
    room: null,
  })
  const [deleting, setDeleting] = useState<Room | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    fetchRooms({
      page: page + 1,
      pageSize,
      q: debouncedSearch,
      status: status === 'all' ? undefined : status,
      capacityMin: Number(capacityMin) > 0 ? Number(capacityMin) : undefined,
      equipment,
    })
      .then((response) => {
        if (cancelled) return
        setData(response)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(getApiErrorMessage(err, 'Не удалось загрузить каталог аудиторий'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedSearch, status, capacityMin, equipment, page, pageSize, reloadToken])

  const resetFilters = () => {
    setSearch('')
    setStatus('all')
    setCapacityMin('')
    setEquipment([])
    setPage(0)
  }

  const toggleEquipment = (key: string) => {
    setEquipment((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    )
    setPage(0)
  }

  const refresh = () => setReloadToken((token) => token + 1)

  const handleSaved = (room: Room) => {
    setDialog({ open: false, mode: 'create', room: null })
    notify(`Аудитория ${room.code} сохранена`)
    refresh()
  }

  const handleConfirmDelete = async () => {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      await deleteRoom(deleting.id)
      notify(`Аудитория ${deleting.code} удалена`)
      setDeleting(null)
      refresh()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Не удалось удалить аудиторию'), 'error')
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Каталог"
        title="Аудитории и доступное оборудование"
        subtitle="Найдите подходящее помещение по номеру, вместимости или оснащению и перейдите к бронированию."
        actions={
          <>
            <Button variant="secondary" onClick={refresh} disabled={loading}>
              <RefreshRounded fontSize="small" />
              Обновить
            </Button>
            <Button
              onClick={() => setDialog({ open: true, mode: 'create', room: null })}
            >
              <AddRounded fontSize="small" />
              Добавить аудиторию
            </Button>
          </>
        }
      />

      <CatalogFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(0)
        }}
        status={status}
        onStatusChange={(value) => {
          setStatus(value)
          setPage(0)
        }}
        capacityMin={capacityMin}
        onCapacityMinChange={(value) => {
          setCapacityMin(value)
          setPage(0)
        }}
        equipment={equipment}
        onToggleEquipment={toggleEquipment}
        onReset={resetFilters}
      />

      {error && data.items.length > 0 && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <RoomsTable
        rooms={data.items}
        loading={loading}
        error={error}
        onRetry={refresh}
        onView={(room) => setDialog({ open: true, mode: 'view', room })}
        onEdit={(room) => setDialog({ open: true, mode: 'edit', room })}
        onDelete={setDeleting}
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
            Найдено аудиторий: <strong>{data.total}</strong>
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

      <RoomFormDialog
        open={dialog.open}
        mode={dialog.mode}
        room={dialog.room}
        onClose={() => setDialog((current) => ({ ...current, open: false }))}
        onSaved={handleSaved}
        onEdit={(room) => setDialog({ open: true, mode: 'edit', room })}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить аудиторию?"
        description={
          deleting
            ? `Аудитория ${deleting.code} «${deleting.name}» будет удалена. Если у неё есть бронирования, сервер не позволит это сделать.`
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
