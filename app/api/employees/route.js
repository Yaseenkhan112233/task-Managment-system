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

  const employees = await ctx.store.listEmployees()
  return json(employees)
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
  if (!payload.name || !payload.email) {
    return error('Name and email are required.')
  }
  if (!payload.password || payload.password.length < 6) {
    return error('Password is required (min 6 characters).')
  }

  const existingUser = await ctx.store.findUserByEmail(payload.email)
  if (existingUser) {
    return error('An account with this email already exists.')
  }

  const employee = await ctx.store.createEmployee({
    name: payload.name,
    email: payload.email,
    skills: payload.skills || [],
    dailyCapacityHours: Number(payload.dailyCapacityHours),
    available: payload.available,
  })

  const { uid } = await createAuthUser({
    email: payload.email,
    password: payload.password,
    displayName: payload.name,
  })

  await ctx.store.setUserProfile(uid, {
    email: payload.email,
    displayName: payload.name,
    role: 'employee',
    employeeId: employee.id,
  })

  return json(
    {
      ...employee,
      message: 'Employee created. They can sign in with their email and password.',
    },
    201,
  )
}
