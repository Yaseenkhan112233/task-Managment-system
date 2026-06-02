'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

export function ProtectedRoute({ children, role }) {
  const { user, profile, loading, sessionReady } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!sessionReady || loading) return

    if (!user) {
      router.replace(`/login?from=${encodeURIComponent(pathname)}`)
      return
    }

    if (role && profile && profile.role !== role) {
      router.replace(profile.role === 'admin' ? '/admin' : '/employee')
    }
  }, [sessionReady, loading, user, profile, role, pathname, router])

  if (!sessionReady || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-600">Loading...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-600">Loading...</p>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
          <p className="font-medium text-amber-900">Profile not found</p>
          <p className="mt-2 text-sm text-amber-800">
            Your account exists but has no role. Contact your administrator to set up your account.
          </p>
        </div>
      </div>
    )
  }

  if (role && profile.role !== role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-600">Loading...</p>
      </div>
    )
  }

  return children
}
