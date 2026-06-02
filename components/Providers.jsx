'use client'

import { useEffect } from 'react'
import { auth } from '@/lib/firebaseClient'
import { setAuthTokenGetter } from '@/lib/api'
import { AuthProvider } from '@/context/AuthContext'
import { AppDataProvider } from '@/context/AppDataContext'

setAuthTokenGetter(() => auth.currentUser?.getIdToken() ?? null)

export function Providers({ children }) {
  useEffect(() => {
    setAuthTokenGetter(() => auth.currentUser?.getIdToken() ?? null)
  }, [])

  return (
    <AuthProvider>
      <AppDataProvider>{children}</AppDataProvider>
    </AuthProvider>
  )
}
