import { authenticateUser } from '@/lib/server/auth'
import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { json } from '@/lib/server/response'

export async function GET(req) {
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  let user = authResult.user
  if (user.role === 'employee') {
    const synced = await ctx.store.syncEmployeeProfile(user.uid)
    if (synced) user = synced
  }

  return json(user)
}
