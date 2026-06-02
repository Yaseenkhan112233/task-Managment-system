'use client'

import { useAppData } from '@/context/AppDataContext'
import { PageHeader, cardClassName } from '@/components/ui'

export default function ActivityLogsPage() {
  const { logs, employeeById, tasks } = useAppData()

  return (
    <div>
      <PageHeader title="Activity Logs" subtitle="Track all assignment and task events." />

      <section className={cardClassName}>
        <div className="space-y-0">
          {logs.map((log, i) => {
            const task = tasks.find((t) => t.id === log.taskId)
            const emp = employeeById[log.employeeId]
            return (
              <div
                key={log.id}
                className={`flex gap-4 py-4 ${i < logs.length - 1 ? 'border-b border-slate-100' : ''}`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                  <span className="text-xs font-bold">→</span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-900">
                    {log.mode === 'manual' ? 'Manual assignment' : 'Assignment'} — {task?.title || log.taskId}
                  </p>
                  <p className="text-sm text-slate-600">
                    Assigned to <strong>{emp?.name || log.employeeId}</strong>
                    {log.note && <span className="text-rose-600"> · {log.note}</span>}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{new Date(log.createdAt).toLocaleString()}</p>
                </div>
              </div>
            )
          })}
          {!logs.length && (
            <p className="py-12 text-center text-slate-500">No activity yet. Assign a task to see logs here.</p>
          )}
        </div>
      </section>
    </div>
  )
}
