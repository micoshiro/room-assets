import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { AuthProvider } from '@/context/auth'
import { NotificationProvider } from '@/context/notifications'
import { theme } from '@/theme'

export function renderWithProviders(ui: ReactElement) {
  return render(
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <NotificationProvider>{ui}</NotificationProvider>
      </AuthProvider>
    </ThemeProvider>,
  )
}
