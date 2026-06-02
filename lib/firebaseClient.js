import { initializeApp, getApps } from 'firebase/app'
import { getAuth, initializeAuth, browserLocalPersistence } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { firebaseWebConfig } from '@/config/firebase.web'

function getFirebaseConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || firebaseWebConfig.apiKey,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || firebaseWebConfig.authDomain,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || firebaseWebConfig.projectId,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || firebaseWebConfig.storageBucket,
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || firebaseWebConfig.messagingSenderId,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || firebaseWebConfig.appId,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || firebaseWebConfig.measurementId,
  }
}

const firebaseApp = getApps().length ? getApps()[0] : initializeApp(getFirebaseConfig())

function createAuth() {
  if (typeof window === 'undefined') {
    return getAuth(firebaseApp)
  }

  try {
    return initializeAuth(firebaseApp, {
      persistence: browserLocalPersistence,
    })
  } catch (error) {
    if (error?.code === 'auth/already-initialized') {
      return getAuth(firebaseApp)
    }
    throw error
  }
}

export { firebaseApp }
export const auth = createAuth()
export const db = getFirestore(firebaseApp)
