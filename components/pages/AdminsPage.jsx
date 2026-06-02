'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAppData } from '@/context/AppDataContext'
import { PageHeader, cardClassName, inputClassName } from '@/components/ui'

const emptyForm = {
  displayName: '',
  email: '',
  password: '',
}

export default function AdminsPage() {
  const { setStatusMessage } = useAppData()
  const [admins, setAdmins] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  async function loadAdmins() {
    setLoading(true)
    try {
      const data = await api.getAdmins()
      setAdmins(data)
    } catch (error) {
      setStatusMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAdmins()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    try {
      await api.createAdmin(form)
      setForm(emptyForm)
      setModalOpen(false)
      await loadAdmins()
      setStatusMessage('Admin account created. Share their email and password so they can sign in.')
    } catch (error) {
      setStatusMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Admin Accounts"
        subtitle="Manage administrator login accounts. Only admins can access the admin panel."
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-950"
          >
            + Add Admin
          </button>
        }
      />

      <section className={cardClassName}>
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading admins...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3">Created</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((admin) => (
                  <tr key={admin.uid} className="border-b border-slate-50 last:border-0">
                    <td className="py-4 pr-4 font-semibold text-slate-900">{admin.displayName}</td>
                    <td className="py-4 pr-4 text-slate-600">{admin.email}</td>
                    <td className="py-4 text-slate-500">
                      {admin.createdAt ? new Date(admin.createdAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
                {!admins.length && (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-slate-500">
                      No admin accounts found. The default admin is created from .env on first run.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
            aria-label="Close modal"
          />
          <div className="relative w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Add Admin</h2>
            <p className="mt-1 text-sm text-slate-500">Creates a new administrator login account.</p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3">
              <input
                className={inputClassName}
                placeholder="Full name"
                value={form.displayName}
                onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                required
              />
              <input
                className={inputClassName}
                type="email"
                placeholder="Email (used for login)"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
              <input
                className={inputClassName}
                type="password"
                placeholder="Login password (min 6 characters)"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                minLength={6}
                required
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-lg border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-lg bg-blue-900 py-2.5 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-60"
                >
                  {submitting ? 'Creating...' : 'Create Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
