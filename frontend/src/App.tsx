import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import CssBaseline from '@mui/material/CssBaseline'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ThemeProvider } from '@mui/material/styles'
import { DomainRounded } from '@mui/icons-material'
import { Header } from '@/components/Header'
import { useAuth } from '@/context/auth'
import { BookingsPage } from '@/pages/BookingsPage'
import { CatalogPage } from '@/pages/CatalogPage'
import { LoginPage } from '@/pages/LoginPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { theme } from '@/theme'

type TabId = 'catalog' | 'bookings' | 'settings'

const TAB_IDS: TabId[] = ['catalog', 'bookings', 'settings']

function tabFromHash(): TabId {
  const hash = window.location.hash.replace(/^#/, '')
  return TAB_IDS.includes(hash as TabId) ? (hash as TabId) : 'catalog'
}

function SplashScreen() {
  return (
    <Box
      sx={{
        display: 'grid',
        minHeight: '100vh',
        placeItems: 'center',
        backgroundColor: '#f4f6fb',
      }}
    >
      <Stack spacing={2} sx={{ alignItems: 'center' }}>
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: 52,
            height: 52,
            color: '#fff',
            background: 'linear-gradient(135deg, #1d4ed8, #0f766e)',
            borderRadius: 3.5,
            boxShadow: '0 14px 30px -16px rgba(29,78,216,.9)',
          }}
        >
          <DomainRounded />
        </Box>
        <CircularProgress size={24} thickness={4} />
        <Typography variant="body2" color="text.secondary">
          Загрузка профиля…
        </Typography>
      </Stack>
    </Box>
  )
}

export default function App() {
  const { isAuthenticated, loading } = useAuth()
  const [active, setActive] = useState<TabId>(tabFromHash)

  useEffect(() => {
    const onHashChange = () => setActive(tabFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = (id: string) => {
    if (!TAB_IDS.includes(id as TabId)) return
    const next = id as TabId
    setActive(next)
    if (window.location.hash !== `#${next}`) {
      window.history.replaceState(null, '', `#${next}`)
    }
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      {loading ? (
        <SplashScreen />
      ) : !isAuthenticated ? (
        <LoginPage onSuccess={() => navigate('catalog')} />
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Header activeNavId={active} onNavigate={navigate} />

          <Box component="main" sx={{ flex: 1, py: { xs: 3, md: 4 } }}>
            <Container maxWidth="xl" sx={{ px: { xs: 2, md: 3 } }}>
              {active === 'catalog' && <CatalogPage />}
              {active === 'bookings' && <BookingsPage />}
              {active === 'settings' && <SettingsPage />}
            </Container>
          </Box>

          <Box component="footer" sx={{ py: 3, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Room &amp; Assets · учёт аудиторий и бронирований
            </Typography>
          </Box>
        </Box>
      )}
    </ThemeProvider>
  )
}
