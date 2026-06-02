'use client'

import { api } from '@/lib/api'
import { useAppData } from '@/context/AppDataContext'
import { PageHeader, cardClassName, inputClassName } from '@/components/ui'

export default function AssignmentsPage() {
  const { tasks, employees, employeeById, loadAllData, setStatusMessage } = useAppData()

  async function handleAssign(taskId, employeeId) {
    if (!employeeId) return
    const response = await api.assignTask(taskId, employeeId)
    await loadAllData()
    setStatusMessage(response.warnings?.length ? response.warnings.join(' | ') : 'Task assigned successfully.')
  }

  const unassigned = tasks.filter((t) => !t.assignedEmployeeId && t.status !== 'Completed')
  const assigned = tasks.filter((t) => t.assignedEmployeeId)

  return (
    <div>
      <PageHeader
        title="Assignments"
        subtitle="Manually assign tasks with smart warnings for skill and capacity fit."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className={cardClassName}>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Unassigned Tasks</h2>
          <div className="space-y-3">
            {unassigned.map((task) => (
              <article key={task.id} className="rounded-lg border border-amber-100 bg-amber-50/50 p-4">
                <h3 className="font-semibold text-slate-900">{task.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{(task.requiredSkills || []).join(', ')} · {task.estimatedHours}h</p>
                <select
                  className={`${inputClassName} mt-3 max-w-xs`}
                  defaultValue=""
                  onChange={(e) => handleAssign(task.id, e.target.value)}
                >
                  <option value="" disabled>Assign to employee...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </article>
            ))}
            {!unassigned.length && <p className="text-sm text-slate-500">All active tasks are assigned.</p>}
          </div>
        </section>

        <section className={cardClassName}>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Current Assignments</h2>
          <div className="space-y-3">
            {assigned.map((task) => (
              <article key={task.id} className="rounded-lg border border-slate-100 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{task.title}</h3>
                    <p className="text-sm text-blue-700">{employeeById[task.assignedEmployeeId]?.name}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{task.status}</span>
                </div>
                {task.warning && <p className="mt-2 text-xs font-medium text-rose-600">{task.warning}</p>}
                <select
                  className={`${inputClassName} mt-3 max-w-xs py-1.5 text-xs`}
                  defaultValue=""
                  onChange={(e) => handleAssign(task.id, e.target.value)}
                >
                  <option value="" disabled>Reassign...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
