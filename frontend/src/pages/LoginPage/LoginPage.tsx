import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import {
  AccessTimeOutlined,
  ArrowForwardRounded,
  DomainRounded,
  EventAvailableRounded,
  InfoOutlined,
  LockOutlined,
  MailOutlined,
  MeetingRoomOutlined,
  PersonOutlined,
  VisibilityOffOutlined,
  VisibilityOutlined,
} from '@mui/icons-material'
import { Button } from '@/components/Button'
import { getApiErrorMessage } from '@/api/http'
import { loginAccount, registerAccount } from '@/api/authApi'
import { DEMO_ACCOUNT, DEMO_PASSWORD } from '@/config/demoAuth'
import { useAuth } from '@/context/auth'
import { useNotifications } from '@/context/notifications'

export interface LoginPageProps {
  onSuccess: () => void
}

type AuthMode = 'login' | 'register'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const FEATURES = [
  {
    icon: MeetingRoomOutlined,
    title: 'Каталог аудиторий',
    text: 'Поиск и фильтры по номеру, вместимости и оборудованию.',
  },
  {
    icon: EventAvailableRounded,
    title: 'Брони без накладок',
    text: 'Пересечение интервалов проверяется до сохранения.',
  },
  {
    icon: AccessTimeOutlined,
    title: 'Время без путаницы',
    text: 'На сервере UTC, в интерфейсе — ваш локальный часовой пояс.',
  },
]

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const { signIn } = useAuth()
  const { notify } = useNotifications()
  const [mode, setMode] = useState<AuthMode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const clearError = () => {
    if (error) setError(null)
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setError(null)
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
  }

  const fillDemoAccount = () => {
    setMode('login')
    setEmail(DEMO_ACCOUNT.email)
    setPassword(DEMO_PASSWORD)
    setConfirmPassword('')
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    setError(null)

    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
      setError('Введите корректный email')
      return
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Введите имя')
        return
      }
      if (password.length < 6) {
        setError('Пароль должен содержать минимум 6 символов')
        return
      }
      if (password !== confirmPassword) {
        setError('Пароли не совпадают')
        return
      }
    } else if (!password) {
      setError('Введите пароль')
      return
    }

    setSubmitting(true)
    try {
      const user =
        mode === 'login'
          ? await loginAccount({ email: normalizedEmail, password })
          : await registerAccount({ name: name.trim(), email: normalizedEmail, password })

      setSubmitting(false)
      signIn({ id: user.id, name: user.name, email: user.email })
      notify(
        mode === 'login'
          ? `Добро пожаловать, ${user.name}!`
          : `Аккаунт создан. Добро пожаловать, ${user.name}!`,
      )
      onSuccess()
    } catch (err) {
      setSubmitting(false)
      setError(
        getApiErrorMessage(
          err,
          mode === 'login' ? 'Неверный email или пароль' : 'Не удалось зарегистрировать аккаунт',
        ),
      )
    }
  }

  return (
    <Box
      component="main"
      sx={{
        display: 'grid',
        minHeight: '100vh',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.05fr) minmax(0, 1fr)' },
        backgroundColor: '#f4f6fb',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          gap: 6,
          overflow: 'hidden',
          p: { md: 6, lg: 8 },
          color: '#fff',
          background: 'linear-gradient(145deg, #0b2450 0%, #1d4ed8 48%, #0f766e 100%)',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: -180,
            right: -160,
            width: 520,
            height: 520,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.18), transparent 66%)',
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            bottom: -220,
            left: -160,
            width: 520,
            height: 520,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.2)',
            boxShadow: '0 0 0 48px rgba(255,255,255,0.04), 0 0 0 118px rgba(255,255,255,0.03)',
          },
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ position: 'relative', zIndex: 1, alignItems: 'center' }}>
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 46,
              height: 46,
              borderRadius: 3,
              background: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.24)',
            }}
          >
            <DomainRounded />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: 19, letterSpacing: '-0.02em' }}>
              Room &amp; Assets
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>
              Учёт аудиторий и бронирований
            </Typography>
          </Box>
        </Stack>

        <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 560, my: 'auto' }}>
          <Typography
            component="p"
            sx={{
              mb: 2,
              color: 'rgba(255,255,255,0.7)',
              fontSize: 12,
              fontWeight: 750,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
            }}
          >
            Внутренний сервис
          </Typography>
          <Typography
            component="p"
            sx={{
              mb: 2.5,
              fontSize: { md: '2.4rem', lg: '3.1rem' },
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.04em',
            }}
          >
            Аудитории, оборудование и брони — в одном месте.
          </Typography>
          <Typography sx={{ mb: 4, color: 'rgba(255,255,255,0.76)', lineHeight: 1.65, maxWidth: 500 }}>
            Войдите, чтобы просматривать каталог, подбирать свободные аудитории и управлять
            расписанием.
          </Typography>

          <Stack spacing={2.25}>
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <Stack key={title} direction="row" spacing={1.75} sx={{ alignItems: 'flex-start' }}>
                <Box
                  sx={{
                    display: 'grid',
                    flex: '0 0 auto',
                    placeItems: 'center',
                    width: 40,
                    height: 40,
                    color: '#bfdbfe',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: 2.5,
                  }}
                >
                  <Icon fontSize="small" />
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 750, fontSize: 15 }}>{title}</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.66)', fontSize: 13, lineHeight: 1.55 }}>
                    {text}
                  </Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 2, sm: 4 },
          py: { xs: 4, sm: 6 },
          background:
            'radial-gradient(circle at 88% 8%, rgba(37,99,235,0.10), transparent 34%), radial-gradient(circle at 8% 92%, rgba(15,118,110,0.08), transparent 30%), #f4f6fb',
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 480 }}>
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', justifyContent: 'center', mb: 3 }}
          >
            <Box
              sx={{
                display: 'grid',
                placeItems: 'center',
                width: 42,
                height: 42,
                color: '#fff',
                background: 'linear-gradient(135deg, #1d4ed8, #0f766e)',
                borderRadius: 3,
              }}
            >
              <DomainRounded />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: 18, lineHeight: 1.1 }}>
                Room &amp; Assets
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Учёт аудиторий и бронирований
              </Typography>
            </Box>
          </Stack>

          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, sm: 4.5 },
              borderRadius: 5,
              border: '1px solid #e0e8f4',
              backgroundColor: 'rgba(255,255,255,0.96)',
              boxShadow: '0 30px 70px -42px rgba(15,23,42,0.42)',
            }}
          >
            <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
              {mode === 'login' ? 'Вход в систему' : 'Регистрация аккаунта'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3, lineHeight: 1.6 }}>
              {mode === 'login'
                ? 'Введите email и пароль аккаунта, чтобы открыть каталог и бронирования.'
                : 'Создайте аккаунт — после регистрации вы сразу попадёте в каталог.'}
            </Typography>

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={2}>
                {error && (
                  <Alert severity="error" onClose={() => setError(null)}>
                    {error}
                  </Alert>
                )}

                {mode === 'register' && (
                  <TextField
                    label="Имя"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value)
                      clearError()
                    }}
                    autoComplete="name"
                    required
                    disabled={submitting}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonOutlined fontSize="small" />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )}

                <TextField
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    clearError()
                  }}
                  autoComplete="email"
                  autoFocus
                  required
                  disabled={submitting}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <MailOutlined fontSize="small" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <TextField
                  label="Пароль"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    clearError()
                  }}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  disabled={submitting}
                  helperText={mode === 'register' ? 'Минимум 6 символов' : undefined}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlined fontSize="small" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            type="button"
                            edge="end"
                            size="small"
                            aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                            onClick={() => setShowPassword((visible) => !visible)}
                          >
                            {showPassword ? (
                              <VisibilityOffOutlined fontSize="small" />
                            ) : (
                              <VisibilityOutlined fontSize="small" />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                {mode === 'register' && (
                  <TextField
                    label="Повторите пароль"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value)
                      clearError()
                    }}
                    autoComplete="new-password"
                    required
                    disabled={submitting}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockOutlined fontSize="small" />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )}

                <Box sx={{ display: 'grid', '& > button': { width: '100%', py: 1.35 } }}>
                  <Button type="submit" disabled={submitting}>
                    {submitting
                      ? mode === 'login'
                        ? 'Вход…'
                        : 'Регистрация…'
                      : mode === 'login'
                        ? 'Войти'
                        : 'Зарегистрироваться'}
                    <ArrowForwardRounded fontSize="small" />
                  </Button>
                </Box>

                <Stack
                  direction="row"
                  sx={{
                    justifyContent: 'center',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 0.5,
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    {mode === 'login' ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}
                  </Typography>
                  <ButtonBase
                    onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                    sx={{
                      px: 0.75,
                      py: 0.25,
                      borderRadius: 1,
                      color: 'primary.main',
                      fontSize: 14,
                      fontWeight: 700,
                      '&:hover': { backgroundColor: '#eff6ff' },
                      '&:focus-visible': { outline: '3px solid rgba(37,99,235,.28)', outlineOffset: 2 },
                    }}
                  >
                    {mode === 'login' ? 'Зарегистрироваться' : 'Войти'}
                  </ButtonBase>
                </Stack>
              </Stack>
            </Box>
          </Paper>

          {mode === 'login' && (
            <Box
              sx={{
                mt: 2.5,
                p: 2.25,
                borderRadius: 3.5,
                border: '1px dashed #c7d5e8',
                backgroundColor: 'rgba(255,255,255,0.6)',
              }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.75 }}>
                <InfoOutlined fontSize="small" color="primary" />
                <Typography variant="body2" sx={{ fontWeight: 750 }}>
                  Демо-доступ
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.55 }}>
                Нажмите на карточку, чтобы подставить данные. Пароль:{' '}
                <Box
                  component="code"
                  sx={{
                    display: 'inline',
                    px: 0.75,
                    py: 0.2,
                    fontFamily: 'ui-monospace, Consolas, monospace',
                    fontSize: '0.86em',
                    color: '#1e3a8a',
                    background: '#eaf2ff',
                    borderRadius: 1,
                  }}
                >
                  {DEMO_PASSWORD}
                </Box>
              </Typography>

              <ButtonBase
                onClick={fillDemoAccount}
                sx={{
                  width: '100%',
                  mt: 1.5,
                  gap: 1.25,
                  justifyContent: 'flex-start',
                  px: 1.25,
                  py: 0.85,
                  textAlign: 'left',
                  borderRadius: 2.5,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#fff',
                  transition: 'border-color .15s ease, background-color .15s ease',
                  '&:hover': { borderColor: '#93c5fd', backgroundColor: '#eff6ff' },
                  '&:focus-visible': { outline: '3px solid rgba(37,99,235,.28)', outlineOffset: 2 },
                }}
              >
                <Avatar
                  sx={{
                    width: 32,
                    height: 32,
                    fontSize: 11.5,
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #0f766e, #0d9488)',
                  }}
                >
                  {getInitials(DEMO_ACCOUNT.name)}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.25 }}>
                    {DEMO_ACCOUNT.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {DEMO_ACCOUNT.email}
                  </Typography>
                </Box>
                <Typography variant="caption" color="primary" sx={{ fontWeight: 700 }}>
                  Подставить
                </Typography>
              </ButtonBase>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  )
}
