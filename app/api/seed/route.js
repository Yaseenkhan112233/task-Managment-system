import { authenticateUser, requireAdminUser } from '@/lib/server/auth'
import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { seedData } from '@/lib/server/seedData'
import { json } from '@/lib/server/response'

export async function POST(req) {
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  const adminError = requireAdminUser(authResult.user)
  if (adminError) return adminError

  await ctx.store.seed(seedData)
  return json({ message: 'Seed data inserted into Firestore.' }, 201)
}
