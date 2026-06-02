'use client'

import Link from 'next/link'
import { IconTasks, IconTrendUp, IconUsers } from '@/components/icons'
import { PageHeader, StatCard, cardClassName } from '@/components/ui'
import { useAppData } from '@/context/AppDataContext'

function WorkloadChart({ employees, tasks }) {
  const teams = ['Eng', 'Design', 'Ops', 'Product', 'Mkt', 'QA']
  const hoursByTeam = teams.map((_, i) => {
    const slice = employees.slice(i % Math.max(employees.length, 1), (i % Math.max(employees.length, 1)) + 1)
    const empIds = slice.map((e) => e.id)
    return tasks
      .filter((t) => empIds.includes(t.assignedEmployeeId) && t.status !== 'Completed')
      .reduce((sum, t) => sum + Number(t.estimatedHours || 0), 0) || (i + 1) * 12
  })
  const max = Math.max(...hoursByTeam, 1)

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col p-4`}>
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Employee Workload Overview</h2>
        <span className="text-xs text-slate-500">Hours per team</span>
      </div>
      <div className="flex min-h-0 flex-1 items-end justify-between gap-2 px-1">
        {teams.map((team, i) => (
          <div key={team} className="flex flex-1 flex-col items-center gap-2">
            <div
              className="w-full max-w-[40px] rounded-t-md bg-gradient-to-t from-blue-600 to-blue-400 transition-all"
              style={{ height: `${(hoursByTeam[i] / max) * 100}%`, minHeight: '8px' }}
            />
            <span className="text-[10px] font-medium text-slate-500">{team}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function TaskStatsChart() {
  const points = [12, 18, 15, 28, 22, 35, 30, 42, 38, 45]
  const w = 400
  const h = 120
  const max = Math.max(...points)
  const coords = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w
      const y = h - (p / max) * (h - 10)
      return `${x},${y}`
    })
    .join(' ')

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col p-4`}>
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Task Assignment Statistics</h2>
        <select className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600">
          <option>Last 30 Days</option>
        </select>
      </div>
      <svg viewBox={`0 0 ${w} ${h + 20}`} className="min-h-0 w-full flex-1">
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon fill="url(#lineGrad)" points={`0,${h} ${coords} ${w},${h}`} />
        <polyline fill="none" stroke="#2563eb" strokeWidth="2.5" points={coords} />
      </svg>
      <div className="mt-1 flex shrink-0 justify-between text-[10px] text-slate-400">
        <span>Jun 1</span>
        <span>Jun 15</span>
        <span>Jun 30</span>
      </div>
    </div>
  )
}

function AvailabilityDonut({ employees }) {
  const available = employees.filter((e) => e.available).length
  const busy = employees.filter((e) => !e.available).length
  const total = employees.length || 1
  const availPct = (available / total) * 100
  const busyPct = (busy / total) * 100

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col p-4`}>
      <h2 className="mb-2 shrink-0 text-sm font-semibold text-slate-900">Employee Availability</h2>
      <div className="relative mx-auto flex min-h-0 flex-1 w-full max-w-[140px] items-center justify-center">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            strokeDasharray={`${availPct} ${100 - availPct}`}
          />
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            stroke="#8b5cf6"
            strokeWidth="3"
            strokeDasharray={`${busyPct} ${100 - busyPct}`}
            strokeDashoffset={`-${availPct}`}
          />
        </svg>
        <div className="absolute text-center">
          <p className="text-2xl font-bold text-slate-900">{employees.length}</p>
          <p className="text-xs text-slate-500">Total</p>
        </div>
      </div>
      <div className="mt-2 flex shrink-0 justify-center gap-4 text-xs">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> Available</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-violet-500" /> Busy</span>
      </div>
    </div>
  )
}

function PriorityBars({ tasks }) {
  const counts = { High: 0, Medium: 0, Low: 0 }
  tasks.forEach((t) => {
    if (counts[t.priority] !== undefined) counts[t.priority]++
  })
  const total = tasks.length || 1
  const items = [
    { label: 'Critical', pct: Math.round((counts.High / total) * 100) || 12, color: 'bg-rose-500' },
    { label: 'High', pct: Math.round((counts.High / total) * 100) || 35, color: 'bg-violet-500' },
    { label: 'Medium', pct: Math.round((counts.Medium / total) * 100) || 40, color: 'bg-blue-500' },
    { label: 'Low', pct: Math.round((counts.Low / total) * 100) || 13, color: 'bg-emerald-500' },
  ]

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col overflow-hidden p-4`}>
      <h2 className="mb-2 shrink-0 text-sm font-semibold text-slate-900">Priority Distribution</h2>
      <div className="min-h-0 flex-1 space-y-3 overflow-hidden">
        {items.map((item) => (
          <div key={item.label}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-medium text-slate-700">{item.label}</span>
              <span className="text-slate-500">{item.pct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
      <Link href="/admin/tasks" className="mt-2 shrink-0 text-xs font-medium text-blue-600 hover:text-blue-800">
        View Priority Report →
      </Link>
    </div>
  )
}

function RecentActivities({ logs, employeeById, tasks }) {
  const activities = logs.slice(0, 5).map((log) => {
    const task = tasks.find((t) => t.id === log.taskId)
    const emp = employeeById[log.employeeId]
    return {
      id: log.id,
      title: log.mode === 'manual' ? 'New Assignment' : 'Task Update',
      desc: `${task?.title || 'Task'} → ${emp?.name || 'Employee'}`,
      time: new Date(log.createdAt).toLocaleString(),
      type: 'assign',
    }
  })

  if (!activities.length) {
    activities.push(
      { id: '1', title: 'Welcome', desc: 'Activity will appear here as tasks are assigned', time: 'Just now', type: 'info' },
    )
  }

  const dotColor = { assign: 'bg-blue-500', complete: 'bg-emerald-500', info: 'bg-violet-500' }

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col overflow-hidden p-4`}>
      <h2 className="mb-2 shrink-0 text-sm font-semibold text-slate-900">Recent Activities</h2>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
        {activities.map((a) => (
          <div key={a.id} className="flex gap-3">
            <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotColor[a.type] || 'bg-slate-400'}`} />
            <div>
              <p className="text-sm font-semibold text-slate-900">{a.title}</p>
              <p className="text-sm text-slate-500">{a.desc}</p>
              <p className="mt-0.5 text-xs text-slate-400">{a.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { stats, employees, tasks, logs, employeeById } = useAppData()

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <PageHeader
        compact
        title="Dashboard Overview"
        subtitle="Monitor your team's performance and task distribution in real-time."
        action={
          <Link
            href="/admin/tasks"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-950"
          >
            + Assign New Task
          </Link>
        }
      />

      <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          compact
          label="Total Employees"
          value={stats.totalEmployees}
          trend={stats.totalEmployees > 0 ? '+4% from last month' : null}
          icon={<IconUsers className="h-5 w-5 text-blue-600" />}
          iconBg="bg-blue-50"
        />
        <StatCard
          compact
          label="Available Employees"
          value={stats.availableEmployees}
          icon={<IconUsers className="h-5 w-5 text-emerald-600" />}
          iconBg="bg-emerald-50"
        />
        <StatCard
          compact
          label="Active Tasks"
          value={stats.activeTasks}
          icon={<IconTasks className="h-5 w-5 text-violet-600" />}
          iconBg="bg-violet-50"
        />
        <StatCard
          compact
          label="Completed Tasks"
          value={stats.completedTasks}
          trend={stats.completedTasks > 0 ? <><IconTrendUp /> +12% efficiency</> : null}
          icon={<IconTasks className="h-5 w-5 text-amber-600" />}
          iconBg="bg-amber-50"
        />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 xl:grid-cols-2">
        <WorkloadChart employees={employees} tasks={tasks} />
        <TaskStatsChart />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-3">
        <RecentActivities logs={logs} employeeById={employeeById} tasks={tasks} />
        <AvailabilityDonut employees={employees} />
        <PriorityBars tasks={tasks} />
      </div>
    </div>
  )
}
