import { authenticateUser, requireAdminUser } from '@/lib/server/auth'
import { deleteAuthUser, updateAuthPassword } from '@/lib/server/firebaseAuth'
import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { json, error } from '@/lib/server/response'

export async function PATCH(req, { params }) {
  const { employeeId } = await params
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

  const employee = await ctx.store.updateEmployee(employeeId, {
    name: payload.name,
    email: payload.email,
    skills: payload.skills || [],
    dailyCapacityHours: Number(payload.dailyCapacityHours),
    available: payload.available,
  })

  if (!employee) return error('Employee not found.', 404)

  if (payload.password) {
    if (payload.password.length < 6) {
      return error('Password must be at least 6 characters.')
    }
    const user = await ctx.store.findUserByEmail(employee.email)
    if (user) {
      await updateAuthPassword(user.uid, payload.password)
    }
  }

  return json(employee)
}

export async function DELETE(req, { params }) {
  const { employeeId } = await params
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const authResult = await authenticateUser(req, ctx.store)
  if (authResult.error) return authResult.error

  const adminError = requireAdminUser(authResult.user)
  if (adminError) return adminError

  try {
    const employee = await ctx.store.getEmployeeById(employeeId)
    if (!employee) return error('Employee not found.', 404)

    const user = await ctx.store.findUserByEmail(employee.email)

    const deleted = await ctx.store.deleteEmployee(employeeId)
    if (!deleted) return error('Employee not found.', 404)

    if (user) {
      await deleteAuthUser(user.uid)
      await ctx.store.deleteUserProfile(user.uid)
    }

    return json({ message: 'Employee and login account deleted.' })
  } catch (err) {
    return error(err.message || 'Failed to delete employee.', 400)
  }
}
