'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { auth } from '@/lib/firebaseClient'
import { api, setDevUserGetter } from '@/lib/api'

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
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function storeProfile(profile) {
  if (profile) localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
  else localStorage.removeItem(PROFILE_STORAGE_KEY)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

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

  const loadProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null)
      return null
    }
    try {
      const data = await api.getMe()
      setProfile(data)
      storeProfile(data)
      return data
    } catch (error) {
      if (error.message?.includes('profile missing') || error.message?.includes('403')) {
        setProfile(null)
        return null
      }
      throw error
    }
  }, [])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true)
      setAuthError('')
      if (!firebaseUser) {
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }

      setUser(firebaseUser)
      try {
        await loadProfile()
      } catch (error) {
        setAuthError(error.message)
        setProfile(null)
      } finally {
        setLoading(false)
      }
    })
    return unsubscribe
  }, [loadProfile])

  const signIn = useCallback(async ({ email, password }) => {
    setAuthError('')
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error))
    }
    const data = await loadProfile()
    if (!data?.role) {
      await signOut(auth)
      throw new Error('No account profile found. Refresh the page and try again, or contact your admin.')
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
      authError,
      setAuthError,
      signIn,
      logout,
      isAdmin: profile?.role === 'admin',
      isEmployee: profile?.role === 'employee',
    }),
    [user, profile, loading, authError, signIn, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
