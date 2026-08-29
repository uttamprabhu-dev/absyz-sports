import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabaseClient'

const STORAGE_USERNAME = 'sports_app_username'
const STORAGE_PASSCODE = 'sports_app_passcode'

const AuthContext = createContext(null)

async function findUser(username, passcode) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('username', username.trim())
    .eq('passcode', passcode)
    .eq('is_active', true)
    .maybeSingle()
  if (error) throw error
  return data
}

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    const username = localStorage.getItem(STORAGE_USERNAME)
    const passcode = localStorage.getItem(STORAGE_PASSCODE)

    ;(async () => {
      try {
        if (username && passcode) {
          const user = await findUser(username, passcode)
          if (user) {
            setProfile(user)
          } else {
            localStorage.removeItem(STORAGE_USERNAME)
            localStorage.removeItem(STORAGE_PASSCODE)
          }
        }
      } catch {
        localStorage.removeItem(STORAGE_USERNAME)
        localStorage.removeItem(STORAGE_PASSCODE)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const login = useCallback(async (username, passcode) => {
    const user = await findUser(username, passcode)
    if (!user) throw new Error('Invalid username or passcode.')
    localStorage.setItem(STORAGE_USERNAME, username.trim())
    localStorage.setItem(STORAGE_PASSCODE, passcode)
    setProfile(user)
    return user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_USERNAME)
    localStorage.removeItem(STORAGE_PASSCODE)
    setProfile(null)
  }, [])

  // Self-service bootstrap for the very first admin. Only meant to be called
  // while the users table is empty (Login.jsx only shows this form then) —
  // nothing at the database level actually enforces that, since there's no
  // RLS, so this is purely a UI convenience rather than a real guarantee.
  const registerFirstAdmin = useCallback(async (username, passcode) => {
    const { data, error } = await supabase
      .from('users')
      .insert({ username: username.trim(), passcode, role: 'admin' })
      .select()
      .single()
    if (error) throw error

    localStorage.setItem(STORAGE_USERNAME, username.trim())
    localStorage.setItem(STORAGE_PASSCODE, passcode)
    setProfile(data)
    return data
  }, [])

  return (
    <AuthContext.Provider value={{ profile, loading, login, logout, registerFirstAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
