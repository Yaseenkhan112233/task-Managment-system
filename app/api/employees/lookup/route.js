import { ensureDatabase } from '@/lib/server/database'
import { getServerContextAsync } from '@/lib/server/context'
import { json, error } from '@/lib/server/response'

export async function GET(req) {
  const ctx = await getServerContextAsync()
  const dbError = ensureDatabase(ctx.firebase)
  if (dbError) return dbError

  const email = new URL(req.url).searchParams.get('email')
  if (!email) return error('Email is required.')

  const employee = await ctx.store.findEmployeeByEmail(email)
  if (!employee) return json({ employeeId: null })
  return json({ employeeId: employee.id, name: employee.name })
}
