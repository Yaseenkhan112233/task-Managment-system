import { authenticateUser, requireEmployeeUser } from '@/lib/server/auth'
import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { json } from '@/lib/server/response'

export async function GET(req) {
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  const employeeError = requireEmployeeUser(authResult.user)
  if (employeeError) return employeeError

  const tasks = await ctx.store.listTasks()
  const mine = tasks.filter((task) => task.assignedEmployeeId === authResult.user.employeeId)
  return json(mine)
}
