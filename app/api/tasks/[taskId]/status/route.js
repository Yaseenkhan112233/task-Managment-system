import { authenticateUser } from '@/lib/server/auth'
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

  const { status } = await req.json()
  const allowed = ['Pending', 'In Progress', 'Completed']
  if (!allowed.includes(status)) {
    return error('Invalid status value.')
  }

  const tasks = await ctx.store.listTasks()
  const task = tasks.find((item) => item.id === taskId)
  if (!task) return error('Task not found.', 404)

  if (authResult.user.role === 'employee' && task.assignedEmployeeId !== authResult.user.employeeId) {
    return error('You can only update your own tasks.', 403)
  }

  const updated = await ctx.store.updateTask(taskId, { status })
  return json(updated)
}
