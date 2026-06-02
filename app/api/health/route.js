import { isDevAuthMode } from '@/lib/server/auth'
import { firestoreStatus } from '@/lib/server/database'
import { getServerContextAsync, getBootstrapResult } from '@/lib/server/context'
import { getFirebaseInitError } from '@/lib/server/firebase'
import { json } from '@/lib/server/response'

export async function GET() {
  const ctx = await getServerContextAsync()
  const status = firestoreStatus(ctx.firebase)
  const bootstrap = getBootstrapResult()

  return json({
    ok: status.configured || status.devMemory,
    usingFirestore: status.usingFirestore,
    devAuth: isDevAuthMode(),
    devMemory: status.devMemory,
    defaultAdminConfigured: Boolean(process.env.DEFAULT_ADMIN_EMAIL && process.env.DEFAULT_ADMIN_PASSWORD),
    defaultAdminReady: bootstrap?.ok ?? null,
    defaultAdminEmail: process.env.DEFAULT_ADMIN_EMAIL?.trim() || null,
    bootstrapError: bootstrap?.ok === false ? bootstrap.message : null,
    firebaseInitError: getFirebaseInitError(),
    vercelHint: !status.usingFirestore
      ? 'Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY in Vercel (not the json file path). See VERCEL_DEPLOY.md'
      : null,
    message: !status.configured && !status.devMemory
      ? 'Add Firebase credentials to .env to persist data in Firestore (see SETUP_FIRESTORE.md)'
      : status.configured
        ? 'Connected to Firestore — all data is persisted'
        : null,
  })
}
