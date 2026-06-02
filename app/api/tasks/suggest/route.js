import { authenticateUser, requireAdminUser } from '@/lib/server/auth'
import { suggestBestEmployee } from '@/lib/server/assignment'
import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { json, error } from '@/lib/server/response'

export async function POST(req) {
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  const adminError = requireAdminUser(authResult.user)
  if (adminError) return adminError

  const taskDraft = await req.json()
  const employees = await ctx.store.listEmployees()
  const tasks = await ctx.store.listTasks()

  if (!taskDraft.dueDate) {
    return error('Due date is required.')
  }

  if (new Date(taskDraft.dueDate).getTime() < Date.now() - 86400000) {
    return error('Due date cannot be in the past.')
  }

  const suggestion = suggestBestEmployee(taskDraft, employees, tasks)
  return json(suggestion)
}
