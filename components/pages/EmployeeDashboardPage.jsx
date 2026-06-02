'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { IconTasks } from '@/components/icons'
import { PageHeader, StatCard, cardClassName } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useAppData } from '@/context/AppDataContext'

function PriorityBars({ tasks }) {
  const counts = { High: 0, Medium: 0, Low: 0 }
  tasks.forEach((t) => {
    if (counts[t.priority] !== undefined) counts[t.priority]++
  })
  const total = tasks.length || 1
  const items = [
    { label: 'High', pct: Math.round((counts.High / total) * 100), color: 'bg-rose-500' },
    { label: 'Medium', pct: Math.round((counts.Medium / total) * 100), color: 'bg-amber-500' },
    { label: 'Low', pct: Math.round((counts.Low / total) * 100), color: 'bg-emerald-500' },
  ]

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col p-4`}>
      <h2 className="mb-2 shrink-0 text-sm font-semibold text-slate-900">My Priority Breakdown</h2>
      {tasks.length ? (
        <div className="min-h-0 flex-1 space-y-3">
          {items.map((item) => (
            <div key={item.label}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium text-slate-700">{item.label}</span>
                <span className="text-slate-500">{counts[item.label]} tasks</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct || 0}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500">No tasks assigned yet.</p>
      )}
    </div>
  )
}

function StatusDonut({ tasks }) {
  const pending = tasks.filter((t) => t.status === 'Pending').length
  const inProgress = tasks.filter((t) => t.status === 'In Progress').length
  const completed = tasks.filter((t) => t.status === 'Completed').length
  const total = tasks.length || 1
  const pendingPct = (pending / total) * 100
  const progressPct = (inProgress / total) * 100
  const completedPct = (completed / total) * 100

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col p-4`}>
      <h2 className="mb-2 shrink-0 text-sm font-semibold text-slate-900">Task Status</h2>
      <div className="relative mx-auto flex min-h-0 flex-1 w-full max-w-[140px] items-center justify-center">
        <svg viewBox="0 0 36 36" className="h-full w-full max-h-[140px] -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            strokeDasharray={`${pendingPct} ${100 - pendingPct}`}
          />
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            stroke="#8b5cf6"
            strokeWidth="3"
            strokeDasharray={`${progressPct} ${100 - progressPct}`}
            strokeDashoffset={`-${pendingPct}`}
          />
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            strokeDasharray={`${completedPct} ${100 - completedPct}`}
            strokeDashoffset={`-${pendingPct + progressPct}`}
          />
        </svg>
        <div className="absolute text-center">
          <p className="text-2xl font-bold text-slate-900">{tasks.length}</p>
          <p className="text-xs text-slate-500">Total</p>
        </div>
      </div>
      <div className="mt-2 flex shrink-0 flex-wrap justify-center gap-2 text-[10px]">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> Pending</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-violet-500" /> In Progress</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Completed</span>
      </div>
    </div>
  )
}

function UpcomingTasks({ tasks }) {
  const upcoming = [...tasks]
    .filter((t) => t.status !== 'Completed')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5)

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col overflow-hidden p-4`}>
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Upcoming Deadlines</h2>
        <Link href="/employee/tasks" className="text-xs font-medium text-blue-600 hover:text-blue-800">
          View all →
        </Link>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        {upcoming.map((task) => (
          <div key={task.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
              <p className="text-xs text-slate-500">Due {task.dueDate} · {task.estimatedHours}h</p>
            </div>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
              task.priority === 'High' ? 'bg-rose-50 text-rose-700' : task.priority === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'
            }`}>
              {task.priority}
            </span>
          </div>
        ))}
        {!upcoming.length && (
          <p className="py-4 text-center text-sm text-slate-500">No upcoming tasks.</p>
        )}
      </div>
    </div>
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

export default function EmployeeDashboardPage() {
  const { profile } = useAuth()
  const { tasks, loading } = useAppData()

  const stats = useMemo(() => {
    const pending = tasks.filter((t) => t.status === 'Pending').length
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length
    const completed = tasks.filter((t) => t.status === 'Completed').length
    const totalHours = tasks
      .filter((t) => t.status !== 'Completed')
      .reduce((sum, t) => sum + Number(t.estimatedHours || 0), 0)
    return { total: tasks.length, pending, inProgress, completed, totalHours }
  }, [tasks])

  if (!profile?.employeeId) {
    return (
      <div className="h-full overflow-y-auto">
        <PageHeader compact title="My Dashboard" subtitle="Overview of your assigned tasks and workload." />
        <ProfileNotLinked email={profile?.email} />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-slate-500">Loading your dashboard...</p>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <PageHeader
        compact
        title="My Dashboard"
        subtitle="Overview of your assigned tasks and workload."
        action={
          <Link
            href="/employee/tasks"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-950"
          >
            View My Tasks
          </Link>
        }
      />

      <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard compact label="Total Assigned" value={stats.total} icon={<IconTasks className="h-5 w-5 text-blue-600" />} iconBg="bg-blue-50" />
        <StatCard compact label="Pending" value={stats.pending} icon={<IconTasks className="h-5 w-5 text-amber-600" />} iconBg="bg-amber-50" />
        <StatCard compact label="In Progress" value={stats.inProgress} icon={<IconTasks className="h-5 w-5 text-violet-600" />} iconBg="bg-violet-50" />
        <StatCard compact label="Active Hours" value={`${stats.totalHours}h`} icon={<IconTasks className="h-5 w-5 text-emerald-600" />} iconBg="bg-emerald-50" />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="min-h-0 lg:col-span-2">
          <UpcomingTasks tasks={tasks} />
        </div>
        <StatusDonut tasks={tasks} />
      </div>

      <div className="min-h-0 flex-1">
        <PriorityBars tasks={tasks} />
      </div>
    </div>
  )
}
