import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'

type NotificationSeverity = 'success' | 'error' | 'info' | 'warning'

interface NotificationContextValue {
  notify: (message: string, severity?: NotificationSeverity) => void
}

const NotificationContext = createContext<NotificationContextValue | null>(null)

interface NotificationState {
  open: boolean
  message: string
  severity: NotificationSeverity
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<NotificationState>({
    open: false,
    message: '',
    severity: 'success',
  })

  const notify = useCallback((message: string, severity: NotificationSeverity = 'success') => {
    setState({ open: true, message, severity })
  }, [])

  const close = useCallback(() => {
    setState((current) => ({ ...current, open: false }))
  }, [])

  const value = useMemo<NotificationContextValue>(() => ({ notify }), [notify])

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Snackbar
        open={state.open}
        autoHideDuration={4500}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={state.severity} variant="filled" onClose={close} sx={{ width: '100%' }}>
          {state.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  )
}

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext)
  if (!context) throw new Error('useNotifications must be used within <NotificationProvider>')
  return context
}
