import { EventNoteOutlined, ListAltOutlined, SettingsOutlined } from '@mui/icons-material'
import type { NavItem } from './header.types'

export const DEFAULT_NAV: NavItem[] = [
  { id: 'catalog', label: 'Каталог аудиторий', icon: ListAltOutlined },
  { id: 'bookings', label: 'Бронирования', icon: EventNoteOutlined },
  { id: 'settings', label: 'Настройки', icon: SettingsOutlined },
]
