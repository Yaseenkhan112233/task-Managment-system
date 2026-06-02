import { firestoreStatus } from '@/lib/server/database'
import { getServerContextAsync, runDefaultAdminBootstrap } from '@/lib/server/context'
import { json } from '@/lib/server/response'

/** Public endpoint — ensures default admin from .env exists before login. */
export async function GET() {
  const ctx = await getServerContextAsync()
  const status = firestoreStatus(ctx.firebase)
  const bootstrap = await runDefaultAdminBootstrap()

  return json({
    firestore: status.usingFirestore,
    defaultAdminEmail: process.env.DEFAULT_ADMIN_EMAIL?.trim() || null,
    defaultAdminReady: bootstrap.ok,
    bootstrap,
    hint: bootstrap.ok
      ? `Sign in with ${bootstrap.email} and the password from DEFAULT_ADMIN_PASSWORD in .env`
      : bootstrap.message,
  })
}
