import { authenticateUser, requireAdminUser } from '@/lib/server/auth'
import { validateManualAssignment } from '@/lib/server/assignment'
import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { json, error } from '@/lib/server/response'

export async function PATCH(req, { params }) {
  const { taskId } = await params
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  const adminError = requireAdminUser(authResult.user)
  if (adminError) return adminError

  const { employeeId } = await req.json()
  const employees = await ctx.store.listEmployees()
  const tasks = await ctx.store.listTasks()
  const task = tasks.find((item) => item.id === taskId)
  const employee = employees.find((item) => item.id === employeeId)

  if (!task || !employee) {
    return error('Task or employee not found.', 404)
  }

  const activeLoad = tasks
    .filter((item) => item.status !== 'Completed' && item.assignedEmployeeId === employee.id)
    .reduce((sum, item) => sum + Number(item.estimatedHours || 0), 0)

  const remaining = employee.dailyCapacityHours - activeLoad
  const warnings = validateManualAssignment(employee, task, remaining)

  const updatedTask = await ctx.store.updateTask(taskId, {
    assignedEmployeeId: employeeId,
    warning: warnings.length ? warnings.join(' | ') : null,
  })

  await ctx.store.addAssignmentLog({
    taskId,
    employeeId,
    mode: 'manual',
    note: warnings.join(' | ') || null,
  })

  return json({ task: updatedTask, warnings })
}
