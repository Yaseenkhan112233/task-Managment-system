import { authenticateUser, requireAdminUser } from '@/lib/server/auth'
import { suggestBestEmployee } from '@/lib/server/assignment'
import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { json, error } from '@/lib/server/response'

export async function GET(req) {
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  const adminError = requireAdminUser(authResult.user)
  if (adminError) return adminError

  const tasks = await ctx.store.listTasks()
  return json(tasks)
}

export async function POST(req) {
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  const adminError = requireAdminUser(authResult.user)
  if (adminError) return adminError

  const payload = await req.json()
  if (!payload.title || !payload.estimatedHours || !payload.dueDate) {
    return error('Title, estimated hours and due date are required.')
  }

  if (new Date(payload.dueDate).getTime() < Date.now() - 86400000) {
    return error('Due date cannot be in the past.')
  }

  const employees = await ctx.store.listEmployees()
  const tasks = await ctx.store.listTasks()
  const suggestion = suggestBestEmployee(payload, employees, tasks)

  const task = await ctx.store.createTask({
    ...payload,
    suggestion: suggestion.reason,
    warning: suggestion.warning,
  })

  if (payload.assignedEmployeeId) {
    await ctx.store.addAssignmentLog({
      taskId: task.id,
      employeeId: payload.assignedEmployeeId,
      mode: 'manual-or-creation',
      note: payload.assignmentWarning || null,
    })
  }

  return json({ ...task, suggestionData: suggestion }, 201)
}
