import { authenticateUser, requireAdminUser } from '@/lib/server/auth'
import { createAuthUser } from '@/lib/server/firebaseAuth'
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

  const admins = await ctx.store.listUsersByRole('admin')
  return json(admins.map(({ uid, email, displayName, createdAt }) => ({ uid, email, displayName, createdAt })))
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
  if (!payload.displayName || !payload.email) {
    return error('Name and email are required.')
  }
  if (!payload.password || payload.password.length < 6) {
    return error('Password is required (min 6 characters).')
  }

  const existingUser = await ctx.store.findUserByEmail(payload.email)
  if (existingUser) {
    return error('An account with this email already exists.')
  }

  const { uid } = await createAuthUser({
    email: payload.email,
    password: payload.password,
    displayName: payload.displayName,
  })

  const profile = await ctx.store.setUserProfile(uid, {
    email: payload.email,
    displayName: payload.displayName,
    role: 'admin',
    employeeId: null,
  })

  return json(
    {
      ...profile,
      message: 'Admin account created. They can sign in with their email and password.',
    },
    201,
  )
}
