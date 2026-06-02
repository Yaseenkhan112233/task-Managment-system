'use client'

import { useMemo, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useAppData } from '@/context/AppDataContext'
import { PageHeader, cardClassName, inputClassName } from '@/components/ui'

const statuses = ['Pending', 'In Progress', 'Completed']
const priorities = ['Low', 'Medium', 'High']

function PriorityBadge({ priority }) {
  const styles = {
    High: 'bg-rose-50 text-rose-700',
    Medium: 'bg-amber-50 text-amber-700',
    Low: 'bg-slate-100 text-slate-600',
  }
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[priority] || styles.Low}`}>
      {priority}
    </span>
  )
}

function StatusBadge({ status }) {
  const styles = {
    Pending: 'bg-blue-50 text-blue-700',
    'In Progress': 'bg-violet-50 text-violet-700',
    Completed: 'bg-emerald-50 text-emerald-700',
  }
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  )
}

function ProfileNotLinked({ email }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
      <p className="font-semibold">Profile not linked yet</p>
      <p className="mt-2">
        Ask your admin to create an employee record with email <strong>{email}</strong>, then sign out and sign in again.
      </p>
    </div>
  )
}

export default function EmployeeTasksPage() {
  const { profile } = useAuth()
  const { tasks, loadEmployeeTasks, setStatusMessage, loading } = useAppData()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ priority: '', status: '' })
  const [updatingId, setUpdatingId] = useState(null)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return tasks.filter((task) => {
      if (filters.priority && task.priority !== filters.priority) return false
      if (filters.status && task.status !== filters.status) return false
      if (query && !task.title?.toLowerCase().includes(query)) return false
      return true
    })
  }, [tasks, search, filters])

  async function handleStatusChange(taskId, status) {
    setUpdatingId(taskId)
    try {
      await api.updateTaskStatus(taskId, status)
      await loadEmployeeTasks()
      setStatusMessage('Task status updated.')
    } catch (error) {
      setStatusMessage(error.message)
    } finally {
      setUpdatingId(null)
    }
  }

  if (!profile?.employeeId) {
    return (
      <div>
        <PageHeader title="My Tasks" subtitle="View and update tasks assigned to you." />
        <ProfileNotLinked email={profile?.email} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="My Tasks"
        subtitle="View your assigned tasks and update their status."
      />

      <section className={cardClassName}>
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <input
            type="search"
            placeholder="Search by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputClassName} flex-1`}
          />
          <select
            className={`${inputClassName} lg:w-44`}
            value={filters.priority}
            onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
          >
            <option value="">All priorities</option>
            {priorities.map((p) => <option key={p}>{p}</option>)}
          </select>
          <select
            className={`${inputClassName} lg:w-44`}
            value={filters.status}
            onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading your tasks...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-4">Title</th>
                  <th className="pb-3 pr-4">Priority</th>
                  <th className="pb-3 pr-4">Estimated Hours</th>
                  <th className="pb-3 pr-4">Due Date</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3">Update Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((task) => (
                  <tr key={task.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-4 pr-4">
                      <p className="font-semibold text-slate-900">{task.title}</p>
                    </td>
                    <td className="py-4 pr-4">
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td className="py-4 pr-4 font-medium text-slate-700">
                      {task.estimatedHours}h
                    </td>
                    <td className="py-4 pr-4 text-slate-600">{task.dueDate}</td>
                    <td className="py-4 pr-4">
                      <StatusBadge status={task.status} />
                    </td>
                    <td className="py-4">
                      <select
                        className={`${inputClassName} w-full max-w-[160px] py-1.5 text-xs`}
                        value={task.status}
                        disabled={updatingId === task.id}
                        onChange={(e) => handleStatusChange(task.id, e.target.value)}
                      >
                        {statuses.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      {tasks.length
                        ? 'No tasks match your filters.'
                        : 'No tasks assigned to you yet. Check back after your admin assigns work.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-500">
            Showing {filtered.length} of {tasks.length} assigned tasks
          </p>
        )}
      </section>
    </div>
  )
}
