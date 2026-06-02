'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { IconTasks, IconTrendUp, IconUsers } from '@/components/icons'
import { PageHeader, StatCard, cardClassName } from '@/components/ui'
import { useAppData } from '@/context/AppDataContext'

function employeeInitials(name = '') {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function getWorkloadRows(employees, tasks) {
  return employees
    .map((employee) => {
      const capacity = Number(employee.dailyCapacityHours || 0)
      const activeHours = tasks
        .filter((t) => t.status !== 'Completed' && t.assignedEmployeeId === employee.id)
        .reduce((sum, t) => sum + Number(t.estimatedHours || 0), 0)
      const utilization =
        capacity > 0 ? Math.round((activeHours / capacity) * 100) : activeHours > 0 ? 100 : 0
      return {
        id: employee.id,
        name: employee.name,
        initials: employeeInitials(employee.name),
        activeHours,
        capacity,
        utilization: Math.min(utilization, 150),
      }
    })
    .sort((a, b) => b.activeHours - a.activeHours)
}

function barColor(utilization) {
  if (utilization > 100) return 'from-rose-600 to-rose-400'
  if (utilization >= 80) return 'from-amber-500 to-amber-400'
  return 'from-blue-600 to-blue-400'
}

function WorkloadChart({ employees, tasks }) {
  const rows = useMemo(() => getWorkloadRows(employees, tasks), [employees, tasks])
  const displayRows = rows.slice(0, 8)
  const maxHours = Math.max(...displayRows.map((r) => r.activeHours), 1)

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col p-4`}>
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Employee Workload Overview</h2>
        <span className="text-xs text-slate-500">Active hours assigned</span>
      </div>

      {!displayRows.length ? (
        <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-slate-500">
          Add employees and assign tasks to see workload.
        </div>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 items-end justify-between gap-1.5 px-1">
            {displayRows.map((row) => (
              <div key={row.id} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-semibold text-slate-600 opacity-0 transition group-hover:opacity-100">
                  {row.activeHours}h
                </span>
                <div
                  className={`w-full max-w-[36px] rounded-t-md bg-gradient-to-t ${barColor(row.utilization)} transition-all`}
                  style={{
                    height: `${Math.max(8, (row.activeHours / maxHours) * 100)}%`,
                    minHeight: row.activeHours > 0 ? '12px' : '4px',
                  }}
                  title={`${row.name}: ${row.activeHours}h active / ${row.capacity}h capacity (${row.utilization}%)`}
                />
                <span className="max-w-full truncate text-[10px] font-medium text-slate-500" title={row.name}>
                  {row.initials}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex shrink-0 flex-wrap justify-center gap-3 text-[10px] text-slate-500">
            {displayRows.map((row) => (
              <span key={row.id} title={row.name}>
                {row.name.split(' ')[0]}: {row.activeHours}h / {row.capacity}h
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function formatShortDate(date) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function buildAssignmentSeries(logs, tasks, dayCount) {
  const buckets = []
  const now = new Date()

  for (let i = dayCount - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)
    buckets.push({ key: d.getTime(), count: 0, date: d })
  }

  const bucketByDay = Object.fromEntries(buckets.map((b) => [b.key, b]))

  logs.forEach((log) => {
    const day = new Date(log.createdAt)
    day.setHours(0, 0, 0, 0)
    const bucket = bucketByDay[day.getTime()]
    if (bucket) bucket.count += 1
  })

  tasks.forEach((task) => {
    if (!task.createdAt || !task.assignedEmployeeId) return
    const day = new Date(task.createdAt)
    day.setHours(0, 0, 0, 0)
    const bucket = bucketByDay[day.getTime()]
    if (!bucket) return
    const alreadyLogged = logs.some(
      (log) => log.taskId === task.id && new Date(log.createdAt).toDateString() === day.toDateString(),
    )
    if (!alreadyLogged) bucket.count += 1
  })

  return buckets
}

function TaskStatsChart({ logs, tasks }) {
  const [range, setRange] = useState(30)
  const buckets = useMemo(
    () => buildAssignmentSeries(logs, tasks, range),
    [logs, tasks, range],
  )
  const points = buckets.map((b) => b.count)
  const total = points.reduce((sum, n) => sum + n, 0)
  const max = Math.max(...points, 1)
  const w = 400
  const h = 120
  const coords = points
    .map((p, i) => {
      const x = points.length > 1 ? (i / (points.length - 1)) * w : w / 2
      const y = h - (p / max) * (h - 10)
      return `${x},${y}`
    })
    .join(' ')

  const firstLabel = buckets[0]?.date ? formatShortDate(buckets[0].date) : ''
  const midLabel = buckets[Math.floor(buckets.length / 2)]?.date
    ? formatShortDate(buckets[Math.floor(buckets.length / 2)].date)
    : ''
  const lastLabel = buckets[buckets.length - 1]?.date
    ? formatShortDate(buckets[buckets.length - 1].date)
    : ''

  return (
    <div className={`${cardClassName} flex h-full min-h-0 flex-col p-4`}>
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Task Assignment Statistics</h2>
          <p className="text-[10px] text-slate-500">{total} assignment{total !== 1 ? 's' : ''} in period</p>
        </div>
        <select
          value={range}
          onChange={(e) => setRange(Number(e.target.value))}
          className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600"
        >
          <option value={7}>Last 7 Days</option>
          <option value={30}>Last 30 Days</option>
        </select>
      </div>

      {total === 0 ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 text-sm text-slate-500">
          <p>No assignments in the last {range} days.</p>
          <Link href="/admin/tasks" className="text-xs font-medium text-blue-600 hover:text-blue-800">
            Create and assign a task →
          </Link>
        </div>
      ) : (
        <>
          <svg viewBox={`0 0 ${w} ${h + 20}`} className="min-h-0 w-full flex-1" preserveAspectRatio="none">
            <defs>
              <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((pct) => (
              <line
                key={pct}
                x1="0"
                y1={h * pct}
                x2={w}
                y2={h * pct}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
            ))}
            <polygon fill="url(#lineGrad)" points={`0,${h} ${coords} ${w},${h}`} />
            <polyline fill="none" stroke="#2563eb" strokeWidth="2.5" points={coords} />
            {points.map((p, i) => {
              const x = points.length > 1 ? (i / (points.length - 1)) * w : w / 2
              const y = h - (p / max) * (h - 10)
              return p > 0 ? <circle key={i} cx={x} cy={y} r="3" fill="#2563eb" /> : null
            })}
          </svg>
          <div className="mt-1 flex shrink-0 justify-between text-[10px] text-slate-400">
            <span>{firstLabel}</span>
            <span>{midLabel}</span>
            <span>{lastLabel}</span>
          </div>
        </>
      )}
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
        <TaskStatsChart logs={logs} tasks={tasks} />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-3">
        <RecentActivities logs={logs} employeeById={employeeById} tasks={tasks} />
        <AvailabilityDonut employees={employees} />
        <PriorityBars tasks={tasks} />
      </div>
    </div>
  )
}
