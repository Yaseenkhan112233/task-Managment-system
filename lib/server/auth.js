import admin from 'firebase-admin'
import { NextResponse } from 'next/server'
import { initFirebase, isFirebaseAdminReady } from './firebase'

export function isDevAuthMode() {
  if (process.env.ALLOW_DEV_AUTH !== 'true') return false
  const firebase = initFirebase()
  return !firebase.usingFirestore || !isFirebaseAdminReady()
}

function readDevUser(req) {
  const header = req.headers.get('x-dev-user')
  if (!header) return null
  try {
    const user = JSON.parse(header)
    if (!user?.uid || !user?.role) return null
    return user
  } catch {
    return null
  }
}

export async function verifyBearerTokenRequest(req) {
  if (isDevAuthMode()) {
    return { ok: true, firebaseUser: null }
  }

  const header = req.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) {
    return {
      error: NextResponse.json({ message: 'Please sign in to continue.' }, { status: 401 }),
    }
  }

  try {
    if (!isFirebaseAdminReady()) {
      return {
        error: NextResponse.json(
          {
            message:
              'Server Firebase is not configured. Add credentials in Vercel Environment Variables — see VERCEL_DEPLOY.md.',
          },
          { status: 503 },
        ),
      }
    }
    const decoded = await admin.auth().verifyIdToken(header.slice(7))
    return { ok: true, firebaseUser: decoded }
  } catch {
    return {
      error: NextResponse.json({ message: 'Invalid or expired session. Please sign in again.' }, { status: 401 }),
    }
  }
}

export async function authenticateUser(req, store) {
  if (isDevAuthMode()) {
    const devUser = readDevUser(req)
    if (!devUser) {
      return {
        error: NextResponse.json(
          {
            message: 'Dev mode: sign in first. Add Firebase credentials to .env for production auth.',
          },
          { status: 401 },
        ),
      }
    }

    const stored = await store.getUserProfile(devUser.uid)
    return { user: stored || devUser }
  }

  const header = req.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) {
    return {
      error: NextResponse.json({ message: 'Please sign in to continue.' }, { status: 401 }),
    }
  }

  try {
    if (!isFirebaseAdminReady()) {
      return {
        error: NextResponse.json(
          {
            message:
              'Server Firebase is not configured. Add credentials in Vercel Environment Variables — see VERCEL_DEPLOY.md.',
          },
          { status: 503 },
        ),
      }
    }
    const decoded = await admin.auth().verifyIdToken(header.slice(7))
    const profile = await store.getUserProfile(decoded.uid)

    if (!profile?.role) {
      return {
        error: NextResponse.json(
          {
            message: 'User profile missing. Ask your admin to create your login account.',
          },
          { status: 403 },
        ),
      }
    }

    return {
      user: {
        uid: decoded.uid,
        email: decoded.email,
        role: profile.role,
        employeeId: profile.employeeId || null,
        displayName: profile.displayName || decoded.email,
      },
    }
  } catch {
    return {
      error: NextResponse.json({ message: 'Invalid or expired session. Please sign in again.' }, { status: 401 }),
    }
  }
}

export function requireAdminUser(user) {
  if (user?.role !== 'admin') {
    return NextResponse.json({ message: 'Admin access only.' }, { status: 403 })
  }
  return null
}

export function requireEmployeeUser(user) {
  if (user?.role !== 'employee') {
    return NextResponse.json({ message: 'Employee access only.' }, { status: 403 })
  }
  if (!user.employeeId) {
    return NextResponse.json(
      {
        message:
          'Your employee profile is not linked. Ask admin to add you with this email, then sign out and sign in again.',
      },
      { status: 403 },
    )
  }
  return null
}
