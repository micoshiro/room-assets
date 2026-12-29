import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Logout, PersonOutlined } from '@mui/icons-material'
import { Button } from '@/components/Button'
import { PageHeader } from '@/components/PageHeader'
import { useAuth } from '@/context/auth'
import { useNotifications } from '@/context/notifications'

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

      <Box sx={{ maxWidth: 720 }}>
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
      </Box>
    </>
  )
}
