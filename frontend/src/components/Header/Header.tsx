import { useState } from 'react'
import {
  Avatar,
  Divider,
  ListItemIcon,
  Menu,
  MenuItem,
  Tooltip,
} from '@mui/material'
import {
  DomainRounded,
  EventNoteOutlined,
  ListAltOutlined,
  Logout,
  NotificationsNoneOutlined,
  PersonOutlined,
  SettingsOutlined,
} from '@mui/icons-material'
import clsx from 'clsx'
import { useAuth } from '@/context/auth'
import { useNotifications } from '@/context/notifications'
import { DEFAULT_NAV } from './header.config'
import { getInitials } from './header.utils'
import type { NavItem } from './header.types'
import s from './Header.module.css'

export interface HeaderProps {
  navItems?: NavItem[]
  activeNavId: string
  onNavigate: (id: string) => void
}

const navIcons: Record<string, NavItem['icon']> = {
  catalog: ListAltOutlined,
  bookings: EventNoteOutlined,
  settings: SettingsOutlined,
}

export function Header({
  navItems = DEFAULT_NAV,
  activeNavId,
  onNavigate,
}: HeaderProps) {
  const { user, signOut } = useAuth()
  const { notify } = useNotifications()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

  const handleSignOut = () => {
    setAnchorEl(null)
    signOut()
    notify('Вы вышли из аккаунта', 'info')
  }

  return (
    <header className={s.header}>
      <div className={s.row}>
        <div className={s.brand}>
          <div className={s.logoBox} aria-hidden>
            <DomainRounded className={s.logoIc} />
          </div>
          <div className={s.brandText}>
            <span className={s.app}>Room &amp; Assets</span>
            <span className={s.subtitle}>Учёт аудиторий и бронирований</span>
          </div>
        </div>

        <nav className={s.nav} aria-label="Основная навигация">
          {navItems.map((item) => {
            const active = item.id === activeNavId
            const Icon = item.icon ?? navIcons[item.id]
            return (
              <button
                key={item.id}
                type="button"
                className={clsx(s.tab, active && s.tabActive)}
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                title={item.label}
              >
                {Icon && <Icon className={s.tabIc} />}
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className={s.spacer} />

        <div className={s.right}>
          <Tooltip title="Уведомления">
            <button
              type="button"
              className={s.iconBtn}
              aria-label="Уведомления"
              onClick={() => notify('Новых уведомлений нет', 'info')}
            >
              <NotificationsNoneOutlined />
            </button>
          </Tooltip>

          {user && (
            <>
              <button
                type="button"
                className={s.userButton}
                onClick={(event) => setAnchorEl(event.currentTarget)}
                aria-label="Открыть меню пользователя"
                aria-haspopup="menu"
                aria-expanded={Boolean(anchorEl)}
              >
                <Avatar src={user.avatarUrl} className={s.avatar}>
                  {getInitials(user.name)}
                </Avatar>
                <span className={s.userText}>
                  <span className={s.userName}>{user.name || 'Пользователь'}</span>
                  <span className={s.userRole}>{user.email ?? 'Аккаунт'}</span>
                </span>
              </button>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                <MenuItem
                  onClick={() => {
                    setAnchorEl(null)
                    onNavigate('settings')
                  }}
                >
                  <ListItemIcon>
                    <PersonOutlined fontSize="small" />
                  </ListItemIcon>
                  Профиль и настройки
                </MenuItem>
                <Divider />
                <MenuItem onClick={handleSignOut}>
                  <ListItemIcon>
                    <Logout fontSize="small" />
                  </ListItemIcon>
                  Выйти
                </MenuItem>
              </Menu>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
