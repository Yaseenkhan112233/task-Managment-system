import { authenticateUser, requireAdminUser } from '@/lib/server/auth'
import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { json } from '@/lib/server/response'

export async function GET(req) {
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  const adminError = requireAdminUser(authResult.user)
  if (adminError) return adminError

  const logs = await ctx.store.listAssignmentLogs()
  return json(logs)
}
