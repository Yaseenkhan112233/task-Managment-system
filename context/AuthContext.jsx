'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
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

function readStoredProfile() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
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
      setProfile(null)
      storeProfile(null)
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
        return cached
      }

      throw error
    }
  }, [])

  useEffect(() => {
    let unsubscribe = () => {}

    async function initAuth() {
      try {
        await setPersistence(auth, browserLocalPersistence)
      } catch {
        // Persistence already set or unavailable
      }

      unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        setAuthError('')

        if (!firebaseUser) {
          setUser(null)
          setProfile(null)
          storeProfile(null)
          setSessionReady(true)
          setLoading(false)
          return
        }

        setUser(firebaseUser)
        try {
          await loadProfile(firebaseUser)
        } catch (error) {
          setAuthError(error.message)
          const cached = readStoredProfile()
          if (cached?.uid === firebaseUser.uid) {
            setProfile(cached)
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
      storeProfile(null)
      throw new Error('No account profile found. Ask your admin to create your login.')
    }
    return data
  }, [loadProfile])

  const logout = useCallback(async () => {
    await signOut(auth)
    storeProfile(null)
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
