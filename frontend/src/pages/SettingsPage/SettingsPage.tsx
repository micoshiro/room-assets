import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import {
  AccessTimeOutlined,
  InfoOutlined,
  Logout,
  OpenInNewRounded,
  PersonOutlined,
} from '@mui/icons-material'
import { getApiRootUrl, getDocsUrl } from '@/config/env'
import { Button } from '@/components/Button'
import { PageHeader } from '@/components/PageHeader'
import { useAuth } from '@/context/auth'
import { useNotifications } from '@/context/notifications'
import { formatDateTime, getLocalTimeZone } from '@/utils/date'

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack
      direction="row"
      sx={{ py: 0.75, gap: 2, justifyContent: 'space-between', alignItems: 'center' }}
    >
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 650, textAlign: 'right' }}>
        {value}
      </Typography>
    </Stack>
  )
}

export function SettingsPage() {
  const { user, signOut } = useAuth()
  const { notify } = useNotifications()
  const timezone = getLocalTimeZone()
  const now = new Date()
  const docsUrl = getDocsUrl()
  const apiRoot = getApiRootUrl()

  const openLink = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleSignOut = () => {
    signOut()
    notify('Вы вышли из аккаунта', 'info')
  }

  if (!user) return null

  return (
    <>
      <PageHeader
        eyebrow="Настройки"
        title="Профиль и параметры приложения"
        subtitle="Профиль хранится в localStorage браузера. После выхода вы вернётесь на форму входа."
      />

      <Box
        sx={{
          display: 'grid',
          gap: 3,
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          alignItems: 'start',
        }}
      >
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" spacing={1.25} sx={{ mb: 2, alignItems: 'center' }}>
              <PersonOutlined color="primary" />
              <Typography variant="h6">Профиль</Typography>
            </Stack>

            <Stack spacing={2}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Avatar
                    src={user.avatarUrl}
                    sx={{
                      width: 58,
                      height: 58,
                      fontWeight: 800,
                      background: 'linear-gradient(135deg, #0f766e, #0d9488)',
                    }}
                  >
                    {(user.name || 'Пользователь')
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join('')
                      .toUpperCase()}
                  </Avatar>
                  <Box>
                    <Typography sx={{ fontWeight: 750, fontSize: 18 }}>
                      {user.name || 'Пользователь'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {user.email || 'email не указан'}
                    </Typography>
                  </Box>
                </Stack>
                <Divider />
                <InfoRow label="Режим" value="Аккаунт" />
                <InfoRow label="ID пользователя" value={user.id || '—'} />
                <Box>
                  <Button variant="secondary" onClick={handleSignOut}>
                    <Logout fontSize="small" />
                    Выйти
                  </Button>
                </Box>
              </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" spacing={1.25} sx={{ mb: 2, alignItems: 'center' }}>
              <AccessTimeOutlined color="primary" />
              <Typography variant="h6">Время и часовой пояс</Typography>
            </Stack>
            <Stack spacing={0.5}>
              <InfoRow label="Локальная таймзона" value={timezone} />
              <InfoRow label="Текущее локальное время" value={formatDateTime(now)} />
              <InfoRow label="UTC сейчас" value={now.toISOString()} />
            </Stack>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              API принимает и возвращает ISO-8601 с таймзоной. В базе данных моменты времени
              хранятся в UTC, а интерфейс переводит их в локальную зону браузера. Поэтому одна и
              та же бронь выглядит по-разному для пользователей из разных городов.
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" spacing={1.25} sx={{ mb: 2, alignItems: 'center' }}>
              <InfoOutlined color="primary" />
              <Typography variant="h6">API и документация</Typography>
            </Stack>
            <Stack spacing={1.5}>
              <InfoRow label="Базовый адрес API" value={apiRoot} />
              <InfoRow label="Документация Scalar" value="/docs" />
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button variant="secondary" size="sm" onClick={() => openLink(docsUrl)}>
                  <OpenInNewRounded fontSize="small" />
                  Открыть Scalar
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openLink(`${apiRoot}/openapi.json`)}
                >
                  <OpenInNewRounded fontSize="small" />
                  OpenAPI JSON
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openLink(`${apiRoot}/api/health`)}
                >
                  <OpenInNewRounded fontSize="small" />
                  /api/health
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" spacing={1.25} sx={{ mb: 2, alignItems: 'center' }}>
              <InfoOutlined color="primary" />
              <Typography variant="h6">О проекте</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65, mb: 2 }}>
              Room &amp; Assets — приложение для учёта аудиторий и бронирований. Фронтенд
              написан на React + TypeScript + Vite + MUI, данные в dev-режиме можно получать из
              MSW или из Fastify-бэкенда с PostgreSQL.
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Chip size="small" label="React 19" />
              <Chip size="small" label="TypeScript 7" />
              <Chip size="small" label="Fastify 5" />
              <Chip size="small" label="Prisma + PostgreSQL" />
              <Chip size="small" label="Docker Compose" />
              <Chip size="small" label="GitHub Actions" />
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </>
  )
}
