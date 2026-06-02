import admin from 'firebase-admin'
import { randomUUID } from 'node:crypto'
import { isDevAuthMode } from './auth'
import { isFirebaseAdminReady } from './firebase'

function requireAdminSdk() {
  if (isDevAuthMode()) return
  if (!isFirebaseAdminReady()) {
    throw new Error(
      'Firebase Admin is not configured on the server. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in Vercel → Settings → Environment Variables.',
    )
  }
}

export async function createAuthUser({ email, password, displayName }) {
  if (isDevAuthMode()) {
    return { uid: `dev_${randomUUID()}`, email: email.toLowerCase() }
  }

  requireAdminSdk()

  try {
    const record = await admin.auth().createUser({
      email: email.toLowerCase(),
      password,
      displayName,
      emailVerified: true,
    })
    return { uid: record.uid, email: record.email }
  } catch (error) {
    if (error.code === 'auth/email-already-exists') {
      throw new Error('An account with this email already exists.')
    }
    throw new Error(error.message || 'Failed to create login account.')
  }
}

export async function updateAuthPassword(uid, password) {
  if (isDevAuthMode()) return
  requireAdminSdk()
  await admin.auth().updateUser(uid, { password })
}

export async function deleteAuthUser(uid) {
  if (isDevAuthMode()) return
  requireAdminSdk()
  try {
    await admin.auth().deleteUser(uid)
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error
  }
}

export async function getAuthUserByEmail(email) {
  if (isDevAuthMode()) return null
  requireAdminSdk()
  try {
    return await admin.auth().getUserByEmail(email.toLowerCase())
  } catch (error) {
    if (error.code === 'auth/user-not-found') return null
    throw error
  }
}

/**
 * Creates or syncs the default admin from .env on every run (idempotent).
 * - Creates Firebase Auth user if missing
 * - Syncs password to DEFAULT_ADMIN_PASSWORD so .env login always works
 * - Ensures Firestore users/{uid} profile with role admin
 */
export async function ensureDefaultAdmin(store) {
  const email = process.env.DEFAULT_ADMIN_EMAIL?.trim()
  const password = process.env.DEFAULT_ADMIN_PASSWORD
  const displayName = process.env.DEFAULT_ADMIN_NAME?.trim() || 'Super Admin'

  if (!email || !password) {
    return {
      ok: false,
      reason: 'missing_env',
      message: 'Set DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD in your .env file.',
    }
  }

  if (password.length < 6) {
    return {
      ok: false,
      reason: 'weak_password',
      message: 'DEFAULT_ADMIN_PASSWORD must be at least 6 characters.',
    }
  }

  const normalized = email.toLowerCase()

  if (isDevAuthMode()) {
    const existingProfile = await store.findUserByEmail(normalized)
    if (!existingProfile) {
      const uid = `dev_admin_${randomUUID()}`
      await store.setUserProfile(uid, {
        email: normalized,
        displayName,
        role: 'admin',
        employeeId: null,
      })
    }
    return { ok: true, email: normalized, devMode: true }
  }

  if (!isFirebaseAdminReady()) {
    return {
      ok: false,
      reason: 'firebase_not_configured',
      message:
        'Firebase Admin is not configured. On Vercel add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY — see VERCEL_DEPLOY.md.',
    }
  }

  try {
    let authUser = await getAuthUserByEmail(normalized)
    let uid = authUser?.uid

    if (!authUser) {
      const created = await createAuthUser({ email: normalized, password, displayName })
      uid = created.uid
    } else {
      requireAdminSdk()
      await admin.auth().updateUser(uid, {
        password,
        displayName,
        emailVerified: true,
      })
    }

    await store.setUserProfile(uid, {
      email: normalized,
      displayName,
      role: 'admin',
      employeeId: null,
    })

    return { ok: true, email: normalized, uid }
  } catch (error) {
    const message = error.message || 'Failed to set up default admin.'
    console.error('Default admin bootstrap failed:', message)
    return { ok: false, reason: 'bootstrap_failed', message }
  }
}
