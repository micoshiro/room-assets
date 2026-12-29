import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export interface UserBrief {
  id?: string
  name?: string
  email?: string
  avatarUrl?: string
}

export interface AuthContextValue {
  user: UserBrief | null
  isAuthenticated: boolean
  loading: boolean
  signIn: (profile: UserBrief) => void
  signOut: () => void
  update: (patch: Partial<UserBrief>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)
const STORAGE_KEY = 'rb:user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserBrief | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setUser(JSON.parse(raw) as UserBrief)
    } catch {

      localStorage.removeItem(STORAGE_KEY)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (loading) return
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(STORAGE_KEY)
  }, [user, loading])

  const signIn = useCallback((profile: UserBrief) => setUser(profile), [])
  const signOut = useCallback(() => setUser(null), [])
  const update = useCallback(
    (patch: Partial<UserBrief>) => setUser((current) => ({ ...(current ?? {}), ...patch })),
    [],
  )

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: Boolean(user), loading, signIn, signOut, update }),
    [user, loading, signIn, signOut, update],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within <AuthProvider>')
  return context
}
