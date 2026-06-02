'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '@/lib/api'
import { IconSearch } from '@/components/icons'
import { useAppData } from '@/context/AppDataContext'
import { cardClassName, inputClassName } from '@/components/ui'

const PAGE_SIZE = 5

const emptyForm = {
  name: '',
  email: '',
  password: '',
  skills: '',
  dailyCapacityHours: 8,
  available: true,
}

const AVATAR_GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-violet-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-blue-600',
]

function avatarGradient(name = '') {
  const code = name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return AVATAR_GRADIENTS[code % AVATAR_GRADIENTS.length]
}

function initials(name = '') {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function getEmployeeWorkload(employee, tasks) {
  const capacity = Number(employee.dailyCapacityHours || 0)
  const activeHours = tasks
    .filter((t) => t.status !== 'Completed' && t.assignedEmployeeId === employee.id)
    .reduce((sum, t) => sum + Number(t.estimatedHours || 0), 0)

  const remaining = Math.max(0, capacity - activeHours)
  const pct = capacity > 0 ? Math.min(100, Math.round((activeHours / capacity) * 100)) : 0

  return { activeHours, remaining, pct }
}

function EmployeeAvatar({ name }) {
  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${avatarGradient(name)} text-xs font-semibold text-white shadow-sm`}
    >
      {initials(name)}
    </div>
  )
}

function SkillBadge({ skill }) {
  return (
    <span className="inline-flex rounded-md bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
      {skill}
    </span>
  )
}

function StatusBadge({ available }) {
  if (available) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Available
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
      Unavailable
    </span>
  )
}

function WorkloadBar({ pct }) {
  const barColor = pct >= 100 ? 'bg-violet-600' : 'bg-blue-900'
  return (
    <div className="min-w-[100px]">
      <p className="mb-1.5 text-xs font-semibold text-slate-700">{pct}%</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function EmployeeFormModal({ open, mode, onClose, onSubmit, form, setForm, submitting }) {
  if (!open) return null

  const isEdit = mode === 'edit'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close modal"
      />
      <div className="relative w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold text-slate-900">{isEdit ? 'Edit Employee' : 'Add Employee'}</h2>
        <p className="mt-1 text-sm text-slate-500">
          {isEdit ? 'Update team member details. Leave password blank to keep current.' : 'Creates employee record and login account.'}
        </p>

        <form onSubmit={onSubmit} className="mt-5 space-y-3">
          <input
            className={inputClassName}
            placeholder="Full name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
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
            placeholder={isEdit ? 'New password (optional)' : 'Login password (min 6 characters)'}
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            minLength={isEdit ? undefined : 6}
            required={!isEdit}
          />
          <input
            className={inputClassName}
            placeholder="Skills (comma separated, e.g. React, Python)"
            value={form.skills}
            onChange={(e) => setForm((p) => ({ ...p, skills: e.target.value }))}
          />
          <input
            className={inputClassName}
            type="number"
            min="1"
            placeholder="Daily capacity (hours)"
            value={form.dailyCapacityHours}
            onChange={(e) => setForm((p) => ({ ...p, dailyCapacityHours: e.target.value }))}
          />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.available}
              onChange={(e) => setForm((p) => ({ ...p, available: e.target.checked }))}
              className="rounded border-slate-300"
            />
            Available for assignment
          </label>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-lg bg-blue-900 py-2.5 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function DeleteConfirmModal({ employee, open, onClose, onConfirm, deleting }) {
  if (!open || !employee) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close modal"
      />
      <div className="relative w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold text-slate-900">Delete Employee</h2>
        <p className="mt-2 text-sm text-slate-600">
          Are you sure you want to delete <strong>{employee.name}</strong>? This action cannot be undone.
        </p>
        <p className="mt-2 text-xs text-amber-700">
          Employees with active assigned tasks cannot be deleted until tasks are reassigned.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 rounded-lg bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ActionsMenu({ employee, isOpen, onToggle, onEdit, onDelete }) {
  const menuRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return

    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onToggle(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onToggle])

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        type="button"
        onClick={() => onToggle(isOpen ? null : employee.id)}
        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        aria-label={`Actions for ${employee.name}`}
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 z-20 mt-1 w-36 origin-top-right rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              onEdit(employee)
              onToggle(null)
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            <svg className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              onDelete(employee)
              onToggle(null)
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>
        </div>
      )}
    </div>
  )
}

export default function EmployeesPage() {
  const { employees, tasks, loadAllData, setStatusMessage } = useAppData()
  const [form, setForm] = useState(emptyForm)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('add')
  const [editingId, setEditingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  function openAddModal() {
    setForm(emptyForm)
    setModalMode('add')
    setEditingId(null)
    setModalOpen(true)
  }

  function openEditModal(employee) {
    setForm({
      name: employee.name,
      email: employee.email,
      password: '',
      skills: (employee.skills || []).join(', '),
      dailyCapacityHours: employee.dailyCapacityHours,
      available: employee.available,
    })
    setModalMode('edit')
    setEditingId(employee.id)
    setModalOpen(true)
  }

  function closeFormModal() {
    setModalOpen(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        name: form.name,
        email: form.email,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        dailyCapacityHours: Number(form.dailyCapacityHours),
        available: form.available,
      }
      if (form.password) payload.password = form.password

      if (modalMode === 'edit' && editingId) {
        await api.updateEmployee(editingId, payload)
        setStatusMessage('Employee updated successfully.')
      } else {
        if (!form.password) {
          setStatusMessage('Password is required when creating an employee.')
          return
        }
        await api.createEmployee({ ...payload, password: form.password })
        setPage(1)
        setStatusMessage('Employee created. Share their email and password so they can sign in.')
      }

      closeFormModal()
      await loadAllData()
    } catch (error) {
      setStatusMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.deleteEmployee(deleteTarget.id)
      setDeleteTarget(null)
      await loadAllData()
      setStatusMessage('Employee deleted successfully.')
    } catch (error) {
      setStatusMessage(error.message)
    } finally {
      setDeleting(false)
    }
  }

  const enrichedEmployees = useMemo(
    () =>
      employees.map((emp) => ({
        ...emp,
        workload: getEmployeeWorkload(emp, tasks),
      })),
    [employees, tasks],
  )

  const filtered = useMemo(() => {
    return enrichedEmployees.filter((emp) => {
      const query = search.trim().toLowerCase()
      const matchesSearch =
        !query ||
        emp.name?.toLowerCase().includes(query) ||
        emp.email?.toLowerCase().includes(query) ||
        (emp.skills || []).some((s) => s.toLowerCase().includes(query))

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'available' && emp.available) ||
        (statusFilter === 'unavailable' && !emp.available)

      return matchesSearch && matchesStatus
    })
  }, [enrichedEmployees, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const rangeStart = filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, filtered.length)

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employee Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage team members, monitor workload distribution, and update availability.
        </p>
      </div>

      <section className={cardClassName}>
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className={`${inputClassName} pl-10`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className={`${inputClassName} lg:w-52`}
          >
            <option value="all">Availability Status</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </select>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-950"
          >
            + Add Employee
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4">Name</th>
                <th className="pb-3 pr-4">Email</th>
                <th className="pb-3 pr-4">Skills</th>
                <th className="pb-3 pr-4">Capacity</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Workload</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((emp) => (
                <tr key={emp.id} className="border-b border-slate-50 last:border-0">
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-3">
                      <EmployeeAvatar name={emp.name} />
                      <span className="font-semibold text-slate-900">{emp.name}</span>
                    </div>
                  </td>
                  <td className="py-4 pr-4 text-slate-500">{emp.email}</td>
                  <td className="py-4 pr-4">
                    <div className="flex max-w-[220px] flex-wrap gap-1">
                      {(emp.skills || []).length
                        ? emp.skills.map((skill) => <SkillBadge key={skill} skill={skill} />)
                        : <span className="text-slate-400">—</span>}
                    </div>
                  </td>
                  <td className="py-4 pr-4 whitespace-nowrap text-slate-600">
                    <span className="font-medium text-slate-800">{emp.dailyCapacityHours}h</span>
                    <span className="text-slate-400"> / </span>
                    <span>{emp.workload.remaining}h rem.</span>
                  </td>
                  <td className="py-4 pr-4">
                    <StatusBadge available={emp.available} />
                  </td>
                  <td className="py-4 pr-4">
                    <WorkloadBar pct={emp.workload.pct} />
                  </td>
                  <td className="py-4 text-right">
                    <ActionsMenu
                      employee={emp}
                      isOpen={openMenuId === emp.id}
                      onToggle={setOpenMenuId}
                      onEdit={openEditModal}
                      onDelete={setDeleteTarget}
                    />
                  </td>
                </tr>
              ))}

              {!paginated.length && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    {employees.length
                      ? 'No employees match your search or filter.'
                      : 'No employees yet. Click "+ Add Employee" or load demo data from the dashboard.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > 0 && (
          <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
            <p className="text-sm text-slate-500">
              Showing {rangeStart} to {rangeEnd} of {filtered.length} employees
            </p>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                Prev
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    n === currentPage
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {n}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      <EmployeeFormModal
        open={modalOpen}
        mode={modalMode}
        onClose={closeFormModal}
        onSubmit={handleSubmit}
        form={form}
        setForm={setForm}
        submitting={submitting}
      />

      <DeleteConfirmModal
        employee={deleteTarget}
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        deleting={deleting}
      />
    </div>
  )
}
