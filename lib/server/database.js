import { error } from './response'

export function isDevMemoryAllowed() {
  return process.env.ALLOW_DEV_AUTH === 'true'
}

export function ensureDatabase(firebase) {
  if (firebase.usingFirestore) return null

  if (isDevMemoryAllowed()) return null

  return error(
    'Firestore is not configured. On Vercel: Project → Settings → Environment Variables — add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY (see VERCEL_DEPLOY.md).',
    503,
  )
}

export function firestoreStatus(firebase) {
  return {
    usingFirestore: firebase.usingFirestore,
    devMemory: isDevMemoryAllowed() && !firebase.usingFirestore,
    configured: firebase.usingFirestore,
  }
}
