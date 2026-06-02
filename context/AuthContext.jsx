'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { auth } from '@/lib/firebaseClient'
import { api, setAuthTokenGetter, setDevUserGetter } from '@/lib/api'

function mapFirebaseAuthError(error) {
  const code = error?.code || ''
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. For the default admin, use DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD from your .env file.'
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/password sign-in is disabled in Firebase. Enable it under Authentication → Sign-in method → Email/Password.'
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Wait a few minutes and try again.'
  }
  return error.message || 'Authentication failed'
}

const AuthContext = createContext(null)
const PROFILE_STORAGE_KEY = 'taskmaster_user_profile'
const SESSION_STORAGE_KEY = 'taskmaster_auth_session'

function readStoredProfile() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function readStoredSession() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function storeProfile(profile) {
  if (typeof window === 'undefined') return
  if (profile) localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
  else localStorage.removeItem(PROFILE_STORAGE_KEY)
}

function storeSession(firebaseUser, profile) {
  if (typeof window === 'undefined' || !firebaseUser) return
  localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      role: profile?.role || null,
      savedAt: Date.now(),
    }),
  )
}

function clearStoredAuth() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(PROFILE_STORAGE_KEY)
  localStorage.removeItem(SESSION_STORAGE_KEY)
}

/** Wait until Firebase has restored persisted auth (first onAuthStateChanged callback). */
function waitForAuthInit() {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, () => {
      unsubscribe()
      resolve()
    })
  })
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(() => readStoredProfile())
  const [loading, setLoading] = useState(true)
  const [sessionReady, setSessionReady] = useState(false)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    setAuthTokenGetter(async (forceRefresh = false) => {
      const current = auth.currentUser
      if (!current) return null
      return current.getIdToken(forceRefresh)
    })
  }, [])

  useEffect(() => {
    setDevUserGetter(() => {
      const active = profile || readStoredProfile()
      if (!active?.uid || !active?.role) return null
      return {
        uid: active.uid,
        email: active.email,
        role: active.role,
        employeeId: active.employeeId || null,
        displayName: active.displayName,
      }
    })
  }, [profile])

  const loadProfile = useCallback(async (firebaseUser, { forceRefresh = false } = {}) => {
    if (!firebaseUser) {
      return null
    }

    const cached = readStoredProfile()
    if (cached?.uid === firebaseUser.uid && cached?.role) {
      setProfile(cached)
    }

    try {
      if (forceRefresh) {
        await firebaseUser.getIdToken(true)
      }
      const data = await api.getMe()
      setProfile(data)
      storeProfile(data)
      storeSession(firebaseUser, data)
      return data
    } catch (error) {
      const missingProfile =
        error.message?.includes('profile missing') || error.message?.includes('403')
      const unauthorized =
        error.message?.includes('sign in') ||
        error.message?.includes('Invalid or expired') ||
        error.message?.includes('401')

      if (missingProfile) {
        setProfile(null)
        storeProfile(null)
        return null
      }

      if (unauthorized && !forceRefresh) {
        return loadProfile(firebaseUser, { forceRefresh: true })
      }

      if (cached?.uid === firebaseUser.uid && cached?.role) {
        storeSession(firebaseUser, cached)
        return cached
      }

      throw error
    }
  }, [])

  useEffect(() => {
    let unsubscribe = () => {}

    async function initAuth() {
      await waitForAuthInit()

      const cachedProfile = readStoredProfile()
      const cachedSession = readStoredSession()
      if (cachedProfile?.role && cachedSession?.uid === cachedProfile.uid) {
        setProfile(cachedProfile)
      }

      unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        setAuthError('')

        if (!firebaseUser) {
          clearStoredAuth()
          setUser(null)
          setProfile(null)
          setSessionReady(true)
          setLoading(false)
          return
        }

        setUser(firebaseUser)
        try {
          const data = await loadProfile(firebaseUser)
          if (data) {
            storeSession(firebaseUser, data)
          }
        } catch (error) {
          setAuthError(error.message)
          const cached = readStoredProfile()
          if (cached?.uid === firebaseUser.uid && cached?.role) {
            setProfile(cached)
            storeSession(firebaseUser, cached)
          } else {
            setProfile(null)
          }
        } finally {
          setSessionReady(true)
          setLoading(false)
        }
      })
    }

    initAuth()
    return () => unsubscribe()
  }, [loadProfile])

  const signIn = useCallback(async ({ email, password }) => {
    setAuthError('')
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error))
    }
    const firebaseUser = auth.currentUser
    if (!firebaseUser) {
      throw new Error('Sign in failed. Please try again.')
    }
    const data = await loadProfile(firebaseUser, { forceRefresh: true })
    if (!data?.role) {
      await signOut(auth)
      clearStoredAuth()
      throw new Error('No account profile found. Ask your admin to create your login.')
    }
    storeSession(firebaseUser, data)
    return data
  }, [loadProfile])

  const logout = useCallback(async () => {
    clearStoredAuth()
    await signOut(auth)
    setProfile(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      sessionReady,
      authError,
      setAuthError,
      signIn,
      logout,
      isAdmin: profile?.role === 'admin',
      isEmployee: profile?.role === 'employee',
      hasStoredSession: Boolean(readStoredSession()?.uid),
    }),
    [user, profile, loading, sessionReady, authError, signIn, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

/** Use in ProtectedRoute — true while Firebase may still be restoring a saved login */
export function hasPersistedLogin() {
  return Boolean(readStoredSession()?.uid && readStoredProfile()?.role)
}
