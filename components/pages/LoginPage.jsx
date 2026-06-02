'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { inputClassName, cardClassName } from '@/components/ui'

export default function LoginPage() {
  const { user, profile, loading, sessionReady, signIn, authError, setAuthError } = useAuth()
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [bootstrapping, setBootstrapping] = useState(true)
  const [bootstrapHint, setBootstrapHint] = useState('')

  const restoringSession = !sessionReady || loading

  useEffect(() => {
    let cancelled = false
    async function prepareAdmin() {
      try {
        const res = await fetch('/api/bootstrap')
        const data = await res.json()
        if (cancelled) return
        if (data.defaultAdminEmail) {
          setForm((prev) => (prev.email ? prev : { ...prev, email: data.defaultAdminEmail }))
        }
        if (!data.defaultAdminReady && data.hint) {
          setBootstrapHint(data.hint)
        }
      } catch {
        if (!cancelled) {
          setBootstrapHint('Could not reach server. Make sure npm run dev is running.')
        }
      } finally {
        if (!cancelled) setBootstrapping(false)
      }
    }
    prepareAdmin()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (restoringSession) return
    if (user && profile) {
      router.replace(profile.role === 'admin' ? '/admin' : '/employee')
    }
  }, [user, profile, restoringSession, router])

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setAuthError('')
    try {
      await signIn({ email: form.email, password: form.password })
    } catch (error) {
      setAuthError(error.message || 'Authentication failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (restoringSession) {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-slate-100">
        <p className="text-sm text-slate-600">Restoring your session...</p>
      </div>
    )
  }

  if (user && profile) {
    return null
  }

  return (
    <div className="flex h-screen overflow-y-auto items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-slate-100 p-4">
      <div className={`${cardClassName} w-full max-w-md`}>
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-blue-900">TaskMaster Pro</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in with the email and password provided by your admin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className={inputClassName}
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            required
          />
          <input
            className={inputClassName}
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            required
          />

          {bootstrapHint && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{bootstrapHint}</p>
          )}

          {authError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{authError}</p>
          )}

          <button
            type="submit"
            disabled={submitting || loading || bootstrapping}
            className="w-full rounded-lg bg-blue-900 py-2.5 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-60"
          >
            {bootstrapping ? 'Preparing account...' : submitting ? 'Please wait...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-slate-500">
          Accounts are created by an administrator. Contact your admin if you need access.
        </p>
      </div>
    </div>
  )
}
